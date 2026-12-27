package app.mousaaid.grid

import android.net.Uri
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.opencv.android.OpenCVLoader
import org.opencv.core.*
import org.opencv.imgcodecs.Imgcodecs
import org.opencv.imgproc.Imgproc
import java.io.File
import kotlin.math.*

class GradeGridModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MousaaidGrid")
    AsyncFunction("suggest") { features: List<String>, verified: List<String>, values: List<String> ->
      suggestions(features,verified,values)
    }
    AsyncFunction("prepare") { uri: String ->
      val cache = requireNotNull(appContext.reactContext).cacheDir.canonicalFile
      val path = File(requireNotNull(Uri.parse(uri).path)).canonicalFile
      require(path.toPath().startsWith(cache.toPath()) && path.length() in 1L..12000000L)
      check(OpenCVLoader.initLocal())
      Grid().prepare(path)
    }
  }
}

private data class Line(val slope: Double, val offset: Double) {
  fun at(x: Double) = slope*x+offset
}

private class Grid {
  private val buffers = mutableListOf<Mat>()
  private fun <T: Mat> T.own(): T { buffers.add(this); return this }
  private val pen = Scalar(0.0)
  private val encoder = MatOfByte().own()
  private val quality = MatOfInt(Imgcodecs.IMWRITE_JPEG_QUALITY, 93).own()

  fun prepare(file: File): Map<String, List<String>> {
    try {
      val gray = Imgcodecs.imread(file.path, Imgcodecs.IMREAD_GRAYSCALE).own()
      require(gray.width() in 600..1600 && gray.height() in 600..1600)
      if (gray.height() > gray.width()) Core.rotate(gray, gray, Core.ROTATE_90_COUNTERCLOCKWISE)
      val corners = locate(gray)
      val blocks = (0 until 25 step 5).map { context(gray, corners, it) }
      val dst = rectangle(120,44)
      val patch = Mat().own()
      val cells = mutableListOf<String>()
      val descriptors = mutableListOf<String>()
      val reader = Glyphs()
      for (r in 0 until 25) for (c in 0 until 13) {
        val src = corners.quad(r,c,r+1,c+1)
        val transform = Imgproc.getPerspectiveTransform(src,dst)
        try {
          Imgproc.warpPerspective(gray,patch,transform,Size(120.0,44.0))
          cells.add(jpeg(patch))
          descriptors.add(reader.encode(patch))
        } finally { transform.release(); src.release() }
      }
      return mapOf("blocks" to blocks, "cells" to cells, "features" to descriptors)
    } finally { buffers.asReversed().forEach { it.release() } }
  }

  private fun jpeg(mat: Mat): String {
    check(Imgcodecs.imencode(".jpg",mat,encoder,quality))
    return Base64.encodeToString(encoder.toArray(),Base64.NO_WRAP)
  }

  private fun rectangle(w: Int,h: Int) = MatOfPoint2f(Point(),Point(w-1.0,0.0),
    Point(w-1.0,h-1.0),Point(0.0,h-1.0)).own()

  private fun Array<Array<Point>>.quad(r: Int,c: Int,b: Int,d: Int) =
    MatOfPoint2f(this[r][c],this[r][d],this[b][d],this[b][c])

  private fun skew(g: Mat): Double {
    val edges = Mat().own()
    val segments = Mat().own()
    val w = g.width()
    Imgproc.Canny(g,edges,60.0,170.0)
    Imgproc.HoughLinesP(edges,segments,1.0,Math.PI/720,50,(w/9).toDouble(),(w/110).toDouble())
    val slopes = (0 until segments.rows()).mapNotNull {
      val (x,y,u,v) = segments.get(it,0)
      if (abs(u-x) >= w/9.0 && abs(v-y) <= .1*abs(u-x)) (v-y)/(u-x) else null
    }.sorted()
    require(slopes.isNotEmpty())
    return (slopes[slopes.size/2]+slopes[(slopes.size-1)/2])/2
  }

  private fun lines(gray: Mat, tilt: Double = 0.0): List<Line> {
    val h = gray.height()
    val w = gray.width()
    val mask = Mat().own()
    Imgproc.adaptiveThreshold(gray,mask,255.0,Imgproc.ADAPTIVE_THRESH_GAUSSIAN_C,Imgproc.THRESH_BINARY_INV,21,7.0)
    val kernel = Mat.ones(max(5,h/30),1,CvType.CV_8U).own()
    Imgproc.morphologyEx(mask,mask,Imgproc.MORPH_OPEN,kernel)
    val pixels = ByteArray(h*w)
    mask.get(0,0,pixels)
    val counts = IntArray(w)
    for (i in pixels.indices) if (pixels[i].toInt()!=0) counts[i%w]++
    val groups = mutableListOf<MutableList<Int>>()
    for (x in counts.indices) if (counts[x] > h*.028) {
      if (groups.isEmpty() || x-groups.last().last()>5) groups.add(mutableListOf())
      groups.last().add(x)
    }
    return groups.mapNotNull { group ->
      var covered=0
      var n=0.0; var sx=0.0; var sy=0.0; var syy=0.0; var sxy=0.0
      for (y in 0 until h) {
        val prev=n
        for (x in group.first()..group.last()) if (pixels[y*w+x].toInt()!=0) {
          n++; sx+=x; sy+=y; syy+=y*y; sxy+=x*y
        }
        if (n>prev) covered++
      }
      if (covered < .4*h) null else {
        val a=(n*sxy-sx*sy)/(n*syy-sy*sy)
        Line(a+tilt,(sx-a*sy)/n-tilt*h/2)
      }
    }
  }

  private fun band(lines: List<Line>, count: Int, center: Double): List<Line> =
    lines.windowed(count+1).single { group ->
      val widths=group.zipWithNext { a,b -> b.at(center)-a.at(center) }.sorted()
      val mid=(widths[count/2-1]+widths[count/2])/2
      mid>=10 && widths.first()>=.72*mid && widths.last()<=1.32*mid
    }

  private fun locate(g: Mat): Array<Array<Point>> {
    val tilt=skew(g)
    val matrix=Mat(2,3,CvType.CV_64F).own()
    matrix.put(0,0,1.0,0.0,0.0,-tilt,1.0,tilt*g.width()/2)
    val flat=Mat().own()
    Imgproc.warpAffine(g,flat,matrix,g.size(),Imgproc.INTER_LINEAR,Core.BORDER_REPLICATE)
    val rows=band(lines(flat.t().own(),tilt),26,g.width()/2.0).drop(1)
    val cols=band(lines(g),14,g.height()/2.0)
    val points=Array(26) { r -> Array(14) { c ->
      val a=rows[r]; val b=cols[c]
      val x=b.at(a.offset)/(1-b.slope*a.slope)
      Point(x,a.at(x))
    }}
    for (r in points.indices) for (c in points[r].indices) {
      val p=points[r][c]
      require(p.x>=0 && p.y>=0 && p.x<g.width() && p.y<g.height())
      if (r>0) require(p.y-points[r-1][c].y>=8)
      if (c>0) require(p.x-points[r][c-1].x>=8)
    }
    return points
  }

  private fun context(g: Mat, corners: Array<Array<Point>>, first: Int): String {
    val page=Mat(192,1004,CvType.CV_8U,Scalar(255.0)).own()
    val src=corners.quad(first,0,first+5,13).own()
    val transform=Imgproc.getPerspectiveTransform(src,rectangle(910,140)).own()
    val block=page.submat(40,180,82,992).own()
    Imgproc.warpPerspective(g,block,transform,block.size())
    val starts=MatOfPoint2f().own()
    Core.perspectiveTransform(MatOfPoint2f(*corners[first]).own(),starts,transform)
    fun label(text: String,x: Double,y: Double) =
      Imgproc.putText(page,text,Point(x,y),Imgproc.FONT_HERSHEY_SIMPLEX,.6,pen,1,Imgproc.LINE_AA)
    for (j in 0..5) {
      val top=12.0+j*28
      Imgproc.rectangle(page,Point(12.0,top),Point(82.0,top+28),pen)
      label(if(j==0) "ID" else "R$j",26.0,top+20)
    }
    starts.toArray().toList().zipWithNext().forEachIndexed { i,(a,b) ->
      val left=82.0+round(a.x)
      Imgproc.rectangle(page,Point(left,12.0),Point(82.0+round(b.x),40.0),pen)
      label("C${i+1}",left+10,32.0)
    }
    Imgproc.rectangle(page,Point(82.0,40.0),Point(992.0,180.0),pen)
    return jpeg(page)
  }
}
