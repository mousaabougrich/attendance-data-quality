package app.mousaaid.grid

import android.util.Base64
import org.opencv.core.*
import org.opencv.imgproc.Imgproc
import org.opencv.objdetect.HOGDescriptor
import java.nio.ByteBuffer
import kotlin.math.*

internal class Glyphs {
  private val hog=HOGDescriptor(Size(48.0,32.0),Size(16.0,16.0),Size(8.0,8.0),Size(8.0,8.0),9)

  fun encode(patch: Mat): String {
    val buffers=mutableListOf<Mat>()
    fun <T: Mat> T.keep(): T { buffers.add(this); return this }
    try {
      val cell=patch.submat(7,37,13,107).keep()
      val clean=Mat().keep()
      Imgproc.morphologyEx(cell,clean,Imgproc.MORPH_CLOSE,Mat.ones(2,2,CvType.CV_8U).keep())
      val pixels=ByteArray(94*30)
      clean.get(0,0,pixels)
      val values=pixels.map { it.toInt() and 255 }.sorted()
      val bg=values[values.size*85/100]
      val scale=max(20,bg-values[values.size*3/100])
      val ink=ByteArray(pixels.size) { ((bg-(pixels[it].toInt() and 255))*255/scale).coerceIn(0,255).toByte() }
      clean.put(0,0,ink)
      val mask=Mat().keep()
      Imgproc.threshold(clean,mask,76.0,255.0,Imgproc.THRESH_BINARY)
      val labels=Mat().keep(); val stats=Mat().keep(); val centers=Mat().keep()
      val count=Imgproc.connectedComponentsWithStats(mask,labels,stats,centers)
      val valid=BooleanArray(count)
      for (i in 1 until count) {
        val center=centers.get(i,0)[0]
        valid[i]=stats.get(i,4)[0]>=10 && stats.get(i,2)[0]<76 &&
          stats.get(i,3)[0]>=4 && center>6 && center<88
      }
      val ids=IntArray(pixels.size)
      labels.get(0,0,ids)
      mask.put(0,0,ByteArray(ids.size) { if (valid[ids[it]]) (-1).toByte() else 0 })
      val box=Imgproc.boundingRect(mask)
      if (box.empty()) return ""
      Imgproc.dilate(mask,mask,Mat.ones(3,3,CvType.CV_8U).keep())
      Core.bitwise_and(clean,mask,clean)
      val s=min(26.0/box.height,42.0/box.width)
      val warp=Mat(2,3,CvType.CV_64F).keep()
      warp.put(0,0,s,0.0,24-s*(box.x+box.width/2.0),0.0,s,16-s*(box.y+box.height/2.0))
      val normalized=Mat().keep()
      Imgproc.warpAffine(clean,normalized,warp,Size(48.0,32.0))
      val features=MatOfFloat().keep()
      hog.compute(normalized,features)
      val vector=features.toArray()
      val norm=sqrt(vector.sumOf { it.toDouble()*it })
      if (norm<1e-6) return ""
      val out=ByteBuffer.allocate(vector.size*4)
      vector.forEach { out.putFloat((it/norm).toFloat()) }
      return Base64.encodeToString(out.array(),Base64.NO_WRAP)
    } finally { buffers.asReversed().forEach { it.release() } }
  }
}

// Only teacher-confirmed examples from the current page enter the fit.
internal fun suggestions(features: List<String>, verified: List<String>, values: List<String>): List<String> {
  require(features.size==325 && verified.size==325 && values.size==325)
  val training=verified.indices.filter { verified[it].isNotEmpty() && features[it].isNotEmpty() }
  val classes=training.map { verified[it] }.distinct()
  val empty=List(325) { "" }
  if (training.size<8 || classes.size<2) return empty
  val vectors=features.map { encoded ->
    if (encoded.isEmpty()) null else {
      val input=ByteBuffer.wrap(Base64.decode(encoded,Base64.NO_WRAP))
      require(input.remaining()==540*4)
      FloatArray(540) { input.float }
    }
  }
  fun kernel(a: Int,b: Int): Double {
    val x=requireNotNull(vectors[a]); val y=requireNotNull(vectors[b])
    var dot=0.0
    for (j in x.indices) dot+=x[j]*y[j]
    return exp(3*(dot-1))
  }
  val n=training.size
  val system=Mat(n,n,CvType.CV_64F)
  val targets=Mat.zeros(n,classes.size,CvType.CV_64F)
  val weights=Mat()
  try {
    training.forEachIndexed { i,a ->
      system.put(i,0,*DoubleArray(n) { j -> kernel(a,training[j]) + (if (i==j) 0.2 else 0.0) })
      targets.put(i,classes.indexOf(verified[a]),1.0)
    }
    if (!Core.solve(system,targets,weights,Core.DECOMP_CHOLESKY)) return empty
    val coeff=DoubleArray(n*classes.size)
    weights.get(0,0,coeff)
    return List(325) { i ->
      if (verified[i].isNotEmpty() || values[i].isEmpty() || vectors[i]==null) return@List ""
      val scores=DoubleArray(classes.size)
      training.forEachIndexed { j,b ->
        val k=kernel(i,b)
        for (c in scores.indices) scores[c]+=k*coeff[j*scores.size+c]
      }
      val best=scores.indices.maxBy { scores[it] }
      val prior=scores.getOrNull(classes.indexOf(values[i])) ?: 0.0
      if (scores[best]-prior>=0.5) classes[best] else if (classes[best]!=values[i]) "?" else ""
    }
  } finally { system.release(); targets.release(); weights.release() }
}
