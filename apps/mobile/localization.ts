export const languages = { en: 'English', fr: 'Français', ar: 'العربية' } as const;
export type Language = keyof typeof languages;

export function supportedLanguage(locale: string): Language {
  const primary = locale.toLowerCase().split(/[-_]/)[0];
  return primary === 'ar' || primary === 'fr' ? primary : 'en';
}

// One entry per label keeps translations together. All three languages are required.
const labels = {
  quickGrid: {en:'Grade grid',fr:'Grille de notes',ar:'شبكة النقط'},
  gridSize: {en:'25 rows × 13 grades',fr:'25 lignes × 13 notes',ar:'25 صفًا × 13 نقطة'},
  gridStart: {en:'Use the complete 25 × 13 sheet with its header at the top.',fr:'Cadrez la grille de 25 × 13 en entier, avec son en-tête en haut.',ar:'ضع شبكة 25 × 13 كاملة مع العنوان في الأعلى.'},
  quickBook: {en:'Excel template',fr:'Modèle Excel',ar:'نموذج Excel'},
  bookCopy: {en:'Fill an existing workbook',fr:'Remplir un classeur existant',ar:'تعبئة ملف موجود'},
  bookStart: {en:'First scan a sheet with student IDs. Choose your workbook after checking the scan.',fr:'Scannez une feuille avec les identifiants des élèves, puis choisissez le classeur après vérification.',ar:'امسح ورقة تتضمن رموز التلاميذ، ثم اختر ملف إكسل بعد المراجعة.'},
  privateScan: {en:'Scans stay on this phone',fr:'Les scans restent sur ce téléphone',ar:'تبقى الصور على هذا الهاتف'},
  accountMenu: {en:'Workspace options',fr:'Options de l’espace',ar:'خيارات مساحة العمل'},
  reviewGrades: {en:'Review grades',fr:'Vérifier les notes',ar:'مراجعة النقط'},
  editGrade: {en:'Edit grade',fr:'Modifier',ar:'تعديل النقطة'},
  checkNext: {en:'Next',fr:'Suivant',ar:'التالي'},
  sheetView: {en:'View full sheet',fr:'Voir toute la feuille',ar:'عرض الورقة كاملة'},
  rowLabel: {en:'Row',fr:'Ligne',ar:'الصف'},
  confirmValue: {en:'Confirm',fr:'Confirmer',ar:'تأكيد'},
  gradeSheet: {en:'Read grades · 25 × 13',fr:'Lire les notes · 25 × 13',ar:'قراءة النقط · 25 × 13'},
  unlock: {en:'Unlock Mousaaid',fr:'Déverrouiller Mousaaid',ar:'فتح مساعد'},
  useCredential: {en:'Use screen lock',fr:'Utiliser le verrouillage',ar:'استخدام قفل الشاشة'},
  lockCopy: {en:'Use your fingerprint, face or device passcode. After two minutes in the background, unsaved scans are cleared.',fr:'Utilisez votre empreinte, votre visage ou le code de votre appareil. Après deux minutes en arrière-plan, les scans non enregistrés sont effacés.',ar:'استخدم بصمة الإصبع أو الوجه أو رمز قفل الجهاز. تُمسح النتائج غير المحفوظة بعد دقيقتين في الخلفية.'},
  lockSetup: {en:'Set a PIN, pattern or password in your device settings first.',fr:'Configurez un code, un schéma ou un mot de passe dans les paramètres de votre appareil.',ar:'اضبط رمزًا أو نمطًا أو كلمة مرور في إعدادات الجهاز أولاً.'},
  lockFailed: {en:'Could not verify your screen lock. Try again.',fr:'Impossible de vérifier le verrouillage. Réessayez.',ar:'تعذّر التحقق من قفل الشاشة. حاول مجددًا.'},
  gradeHelp: {en:'Original photo · Grades only. Check row order and blanks against the photo. Tap a grade to correct it.',fr:'Photo originale · Notes seules. Vérifiez les lignes et les cases vides sur la photo. Touchez une note pour la corriger.',ar:'الصورة الأصلية · النقط فقط. راجع ترتيب الصفوف والخانات الفارغة مع الصورة. اضغط على نقطة لتصحيحها.'},
  gradeError: {en:'Could not verify this 25 × 13 grid. Use a complete landscape photo with the heading at the top, or try Read sheet for other layouts.',fr:'Grille 25 × 13 non vérifiée. Utilisez une photo complète en paysage avec le titre en haut ou la lecture standard pour un autre format.',ar:'تعذر التحقق من شبكة 25 × 13. استخدم صورة أفقية كاملة والعنوان في الأعلى أو القراءة العادية لبقية الجداول.'},
  allGrades: {en:'All',fr:'Tout',ar:'الكل'},
  checkedGrade: {en:'Checked',fr:'Vérifié',ar:'تم التحقق'},
  originalGrade: {en:'Original reading',fr:'Lecture initiale',ar:'القراءة الأصلية'},
  suggestion: {en:'Compare with',fr:'Comparer avec',ar:'قارن مع'},
  confirmGrade: {en:'Confirm grade',fr:'Confirmer la note',ar:'تأكيد النقطة'},
  saveNext: {en:'Confirm and continue',fr:'Confirmer et continuer',ar:'تأكيد ومتابعة'},
  gradeRange: {en:'Enter 0–20 or clear the field for a blank.',fr:'Saisissez une note de 0 à 20 ou effacez le champ.',ar:'أدخل نقطة بين 0 و20 أو امسح الحقل لتركه فارغاً.'},
  gradeWarning: {en:'Some grades are unchecked. This file contains only grades in photo order, without student names or IDs. Save anyway?',fr:'Certaines notes restent à vérifier. Le fichier contient les notes dans l’ordre de la photo, sans noms ni identifiants. Enregistrer ? ',ar:'بعض النقط لم تتم مراجعتها. يحتوي الملف على النقط فقط بترتيب الصورة دون أسماء أو معرفات. هل تريد الحفظ؟'},
  noFlags: {en:'No flagged grades. Check the rest against the photo.',fr:'Aucune note signalée. Vérifiez les autres sur la photo.',ar:'لا توجد تنبيهات. راجع باقي النقط مع الصورة.'},
  comparingGrades: {en:'Checking handwriting…',fr:'Vérification de l’écriture…',ar:'جارٍ التحقق من الخط…'},
  checkUnavailable: {en:'Handwriting comparison unavailable. Check each cell.',fr:'Comparaison indisponible. Vérifiez chaque case.',ar:'المقارنة غير متاحة. راجع كل خانة.'},
  loginCopy: {
    en: "Sign in to your teaching workspace.",
    fr: "Connectez-vous à votre espace enseignant.",
    ar: "سجّل الدخول إلى فضاء الأستاذ.",
  },
  signIn: { en: "Sign in", fr: "Se connecter", ar: "تسجيل الدخول" },
  signOut: { en: "Sign out", fr: "Se déconnecter", ar: "تسجيل الخروج" },
  username: { en: "Username", fr: "Identifiant", ar: "اسم المستخدم" },
  password: { en: "Password", fr: "Mot de passe", ar: "كلمة المرور" },
  reveal: { en: "Show password", fr: "Afficher le mot de passe", ar: "إظهار كلمة المرور" },
  conceal: { en: "Hide password", fr: "Masquer le mot de passe", ar: "إخفاء كلمة المرور" },
  demoLogin: { en: "Demo login", fr: "Accès démo", ar: "حساب تجريبي" },
  loginError: {
    en: "Use admin for both fields to try the demo.",
    fr: "Pour la démo, saisissez admin dans les deux champs.",
    ar: "للتجربة، اكتب admin في كلا الحقلين.",
  },
  greeting: { en: "Welcome back", fr: "Bon retour", ar: "أهلاً بعودتك" },
  scanTitle: { en: "Scan a sheet", fr: "Scanner une feuille", ar: "مسح ورقة القسم" },
  scanCopy: {
    en:'Turn a photo into Excel or PDF.',
    fr:'Transformez une photo en fichier Excel ou PDF.',
    ar:'حوّل صورة إلى ملف Excel أو PDF.',
  },
  importCopy: {
    en: "Use a photo already on your phone.",
    fr: "Utilisez une photo de votre téléphone.",
    ar: "اختر صورة محفوظة على هاتفك.",
  },
  trySheet: { en: "Practice with a sample", fr: "Essayer un exemple", ar: "جرّب نموذجاً" },
  shortcuts: { en: "Quick tools", fr: "Outils rapides", ar: "أدوات سريعة" },
  readyTitle: { en: "Review your sheet", fr: "Vérifier le tableau", ar: "مراجعة الجدول" },
  demoHint: {
    en: "Try editing a grade, then export the file.",
    fr: "Modifiez une note, puis exportez le fichier.",
    ar: "جرّب تعديل نقطة ثم صدّر الملف.",
  },
  exportSheet: { en: "Marks", fr: "Notes", ar: "النقط" },
  exportTable: { en: "Table", fr: "Tableau", ar: "الجدول" },
  skipScan: {en:'Adjusting page… Use original now',fr:'Correction… Garder l’original',ar:'جارٍ التصحيح… استخدم الأصل الآن'},
  useOriginal: {en:'Show original photo',fr:'Afficher l’original',ar:'عرض الصورة الأصلية'},
  useEnhanced: {en:'Show adjusted page',fr:'Afficher la page corrigée',ar:'عرض الصفحة المصححة'},
  checkName: {en:'Check spelling or missing name',fr:'Vérifiez le nom et son orthographe',ar:'تحقق من الاسم وكتابته'},
  checkGrade: {en:'Check this grade against the photo (0–20)',fr:'Vérifiez la note sur la photo (0–20)',ar:'تحقق من النقطة في الصورة (0–20)'},
  checkId: {en:'Missing, unclear or duplicate ID',fr:'Identifiant absent, illisible ou en double',ar:'رمز مفقود أو غير واضح أو مكرر'},
  checkSymbol: {en:'Check unclear text or attendance symbol',fr:'Vérifiez le texte ou le signe de présence',ar:'تحقق من النص أو علامة الحضور'},
  mapMore: {en:'+ Map another column',fr:'+ Associer une autre colonne',ar:'+ ربط عمود آخر'},
  nextRows: {en:'Next matches',fr:'Correspondances suivantes',ar:'المطابقات التالية'},
  template: {en:'Use Excel template',fr:'Utiliser un modèle Excel',ar:'استخدام نموذج Excel'},
  chooseSheet: {en:'Choose a worksheet',fr:'Choisir une feuille',ar:'اختر ورقة العمل'},
  sourceColumn: {en:'Scanned column',fr:'Colonne photographiée',ar:'عمود الصورة'},
  targetColumn: {en:'Empty column in template',fr:'Colonne vide du modèle',ar:'عمود فارغ في النموذج'},
  templateHelp: {en:'Match by exact student ID. Only empty cells will be filled. Check each match before saving a copy.',fr:'Correspondance par identifiant exact. Seules les cellules vides seront remplies. Vérifiez avant d’enregistrer une copie.',ar:'المطابقة برمز التلميذ نفسه. ستُملأ الخانات الفارغة فقط. راجع المطابقات قبل حفظ نسخة.'},
  templateError: {en:'Choose a simple .xlsx under 2 MB with one student ID column and labelled columns. Protected or merged sheets are unsupported.',fr:'Choisissez un .xlsx simple de moins de 2 Mo avec une colonne d’identifiants et des en-têtes, sans protection ni fusion.',ar:'اختر ملف ‎.xlsx‎ بسيطًا أقل من 2 ميغابايت مع عمود رموز وعناوين، بلا حماية أو دمج.'},
  conflict: {en:'Check for missing, duplicate or unmatched IDs, uncertain values or occupied destination cells.',fr:'Vérifiez les identifiants absents, en double ou inconnus, les valeurs incertaines et les cellules déjà remplies.',ar:'تحقق من الرموز المفقودة أو المكررة أو غير المطابقة والقيم غير الواضحة والخانات الممتلئة.'},
  copy: {en:'Export a copy',fr:'Exporter une copie',ar:'تصدير نسخة'},
  exportMark: { en: "Mark", fr: "Note", ar: "النقطة" },
  exportReview: { en: "Review", fr: "Vérification", ar: "المراجعة" },
  exportCheckMark: { en: "Check mark", fr: "Vérifier la note", ar: "تحقّق من النقطة" },
  exportBlank: { en: "Blank or unreadable", fr: "Vide ou illisible", ar: "فارغة أو غير مقروءة" },
  exportCheckName: { en: "Check name", fr: "Vérifier le nom", ar: "تحقّق من الاسم" },
  exportCheckId: { en: "Check student ID", fr: "Vérifier l’identifiant", ar: "تحقّق من معرّف التلميذ" },
  exportConfirm: {
    en: "Confirm student match",
    fr: "Vérifier la correspondance avec l’élève",
    ar: "تحقّق من مطابقة التلميذ",
  },
  editHint: {
    en: "Tap any cell to correct it before sharing.",
    fr: "Touchez une cellule pour la corriger avant le partage.",
    ar: "اضغط على أي خلية لتصحيحها قبل المشاركة.",
  },
  splitDigits: {
    en: "Check the space between these digits against the photo.",
    fr: "Vérifiez sur la photo l’espace entre ces chiffres.",
    ar: "تحقّق من المسافة بين هذه الأرقام بمقارنتها بالصورة.",
  },
  editCell: { en: "Edit cell", fr: "Modifier la cellule", ar: "تعديل الخلية" },
  saveCell: { en: "Save correction", fr: "Enregistrer la correction", ar: "حفظ التصحيح" },
  blank: { en: "Empty cell", fr: "Cellule vide", ar: "خلية فارغة" },
  previewPrivacy: {
    en: "PC preview · Only use fictional sheets. The photo is sent over local Wi-Fi.",
    fr: "Test sur PC · Utilisez des exemples fictifs. La photo est envoyée via le Wi-Fi local.",
    ar: "تجربة عبر الحاسوب · استخدم بيانات وهمية فقط. تُرسَل الصورة عبر شبكة واي فاي المحلية.",
  },
  language: { en: "Language", fr: "Langue", ar: "اللغة" },
  documentLanguage: { en: "Language on the sheet", fr: "Langue du document", ar: "لغة الكشف" },
  checkEntry: {
    en: "Check this entry carefully against the photo.",
    fr: "Vérifiez attentivement cette entrée sur la photo.",
    ar: "راجع هذه البيانات بعناية في الصورة.",
  },
  savePdf: { en: "Save PDF", fr: "Enregistrer le PDF", ar: "حفظ PDF" },
  saveExcel: { en: "Save Excel", fr: "Enregistrer le fichier Excel", ar: "حفظ Excel" },
  offlineSetup: {
    en: "Preparing the offline reader for first use…",
    fr: "Préparation du lecteur hors ligne pour la première utilisation…",
    ar: "جارٍ تجهيز القارئ لأول استخدام دون إنترنت…",
  },
  offlineImportFailed: {
    en: "Could not prepare the reader. Free 2 GB of space and retry. If this continues, reinstall the complete APK.",
    fr: "Libérez 2 Go puis réessayez. Si le problème persiste, réinstallez l’APK complet.",
    ar: "تعذّر تجهيز القارئ. حرّر ٢ غيغابايت ثم حاول مجددًا. إذا استمر المشكل فأعد تثبيت التطبيق الكامل.",
  },
  offlineAndroidReading: {
    en: "Reading on this phone…",
    fr: "Lecture sur ce téléphone…",
    ar: "جارٍ القراءة على هذا الهاتف…",
  },
  offlineAndroidFailed: {
    en: "Could not read the sheet on this phone. Try a smaller, clearer table.",
    fr: "Lecture impossible sur ce téléphone. Essayez un tableau plus petit et plus net.",
    ar: "تعذرت قراءة الجدول على هذا الهاتف. جرّب جدولاً أصغر وأوضح.",
  },
  offlineTest: {
    en: "Read on this iPhone (test)",
    fr: "Lire sur cet iPhone (test)",
    ar: "قراءة على هذا الآيفون (اختبار)",
  },
  offlineFiles: {
    en: "Copy both PaddleOCR-VL 1.8 GGUF files into On My iPhone → Mousaaid in Files, then try again.",
    fr: "Copiez les deux fichiers GGUF de PaddleOCR-VL 1.8 dans Sur mon iPhone → Mousaaid, puis réessayez.",
    ar: "انسخ ملفّي GGUF لنموذج PaddleOCR-VL 1.8 إلى مجلد Mousaaid على الآيفون ثم أعد المحاولة.",
  },
  offlineReading: {
    en: "Reading on this iPhone…",
    fr: "Lecture sur cet iPhone…",
    ar: "جارٍ القراءة على الآيفون…",
  },
  offlineFailed: {
    en: "On-device recognition failed. Check the model files or try a clearer photo with fewer rows.",
    fr: "Échec de lecture sur l’iPhone. Vérifiez les modèles ou photographiez moins de lignes avec plus de netteté.",
    ar: "تعذرت القراءة على الآيفون. تحقق من ملفات النموذج أو التقط صورة أوضح بعدد أقل من الصفوف.",
  },
  extractPhoto: { en: "Read sheet", fr: "Lire le tableau", ar: "قراءة الجدول" },
  sharePdf: { en: "Share or save PDF", fr: "Partager ou enregistrer le PDF", ar: "مشاركة ملف PDF أو حفظه" },
  pdfFailed: {
    en: "Could not create or share the PDF. Try again.",
    fr: "Impossible de créer ou de partager le PDF. Réessayez.",
    ar: "تعذر إنشاء ملف PDF أو مشاركته. أعد المحاولة.",
  },
  photoSmall: {
    en: "The sheet is too small. Move closer and keep all four corners visible.",
    fr: "Le tableau est trop petit. Rapprochez-vous en gardant les quatre coins visibles.",
    ar: "الورقة صغيرة جداً. اقترب منها وأبقِ زواياها الأربع ظاهرة.",
  },
  photoContrast: {
    en: "The sheet has too little contrast. Use even light and avoid glare.",
    fr: "Le contraste est insuffisant. Éclairez la feuille uniformément et évitez les reflets.",
    ar: "التباين ضعيف. استخدم إضاءة متوازنة وتجنب الانعكاسات.",
  },
  photoBlur: {
    en: "The photo looks blurry. Tap to focus and hold the phone steady.",
    fr: "La photo semble floue. Faites la mise au point et stabilisez le téléphone.",
    ar: "تبدو الصورة ضبابية. اضغط لضبط التركيز وثبّت الهاتف.",
  },
  pageCropped: {
    en: "Page edges detected and cropped.",
    fr: "Les bords de la feuille ont été détectés et recadrés.",
    ar: "تم تحديد حواف الورقة وقص الصورة.",
  },
  excelReady: { en: "Your Excel file is ready.", fr: "Votre fichier Excel est prêt.", ar: "ملف إكسل جاهز." },
  reviewNames: { en: "Review student names", fr: "Vérifier les noms des élèves", ar: "مراجعة أسماء التلاميذ" },
  nameReviewHint: {
    en: "Compare names with the photo. Corrections update your Excel file.",
    fr: "Comparez les noms à la photo. Les corrections sont enregistrées dans le fichier Excel.",
    ar: "قارن الأسماء بالصورة. يتم حفظ التصحيحات في ملف إكسل.",
  },
  doneNames: { en: "Save names", fr: "Enregistrer les noms", ar: "حفظ الأسماء" },
  shareExcel: {
    en: "Share or save Excel",
    fr: "Partager ou enregistrer le fichier Excel",
    ar: "مشاركة ملف إكسل أو حفظه",
  },
  processingPhoto: {
    en: "Reading the sheet on the PC GPU…",
    fr: "Lecture du document sur le GPU du PC…",
    ar: "جارٍ قراءة الكشف على المعالج الرسومي للحاسوب…",
  },
  connectionFailed: {
    en: "Cannot reach the PC. Keep the OCR service running and both devices on the same Wi-Fi.",
    fr: "Connexion au PC impossible. Gardez le service OCR actif et les deux appareils sur le même Wi-Fi.",
    ar: "تعذر الاتصال بالحاسوب. أبقِ خدمة القراءة قيد التشغيل والجهازين على شبكة واي فاي نفسها.",
  },
  localNetworkIOS: {
    en: "In iPhone Settings, allow Local Network access for the app.",
    fr: "Dans les réglages de l’iPhone, autorisez l’accès au réseau local pour l’application.",
    ar: "اسمح للتطبيق بالوصول إلى الشبكة المحلية في إعدادات الآيفون.",
  },
  readFailed: {
    en: "The sheet could not be read. Retake the photo with the whole table in view.",
    fr: "Le document n’a pas pu être lu. Reprenez une photo nette du tableau complet.",
    ar: "تعذرت قراءة الكشف. التقط صورة أوضح للجدول كاملاً.",
  },
  excelSaveFailed: {
    en: "The sheet was read, but the Excel file could not be saved on this phone. Check available storage and try again.",
    fr: "Le document a été lu, mais le fichier Excel n’a pas pu être enregistré. Vérifiez l’espace disponible et réessayez.",
    ar: "تمت قراءة الكشف لكن تعذر حفظ ملف Excel على الهاتف. تحقق من المساحة المتاحة وحاول مجدداً.",
  },
  excelShareFailed: {
    en: "The Excel file is saved, but sharing failed. Try opening the share sheet again.",
    fr: "Le fichier Excel est enregistré, mais le partage a échoué. Réessayez de le partager.",
    ar: "تم حفظ ملف Excel لكن تعذرت مشاركته. حاول فتح المشاركة مجدداً.",
  },
  conversionTimeout: {
    en: "Conversion timed out. Check the PC service and try again.",
    fr: "La conversion a dépassé le délai. Vérifiez le service sur le PC et réessayez.",
    ar: "انتهت مهلة التحويل. تحقق من خدمة الحاسوب وحاول مجدداً.",
  },
  photoPrepareFailed: {
    en: "The phone could not prepare this photo as JPEG. Select the photo again or take a new one.",
    fr: "Le téléphone n’a pas pu convertir cette photo en JPEG. Sélectionnez-la à nouveau ou prenez une autre photo.",
    ar: "تعذر تجهيز الصورة بصيغة JPEG على الهاتف. اختر الصورة مجدداً أو التقط صورة جديدة.",
  },
  experimentalConnection: {
    en: "Experimental preview. Use fictional sheets over local HTTP. Use HTTPS for student data. Check every name and mark. This exports a new workbook; Massar template mapping is pending.",
    fr: "Aperçu expérimental. Utilisez des exemples fictifs en HTTP local et HTTPS pour les données des élèves. Vérifiez chaque nom et note. Un nouveau fichier est exporté ; le modèle Massar reste à intégrer.",
    ar: "نسخة تجريبية. استخدم أمثلة وهمية عبر HTTP المحلي واتصال HTTPS لبيانات التلاميذ. راجع كل اسم ونقطة. يُصدَّر ملف جديد، وإدماج نموذج مسار لم يكتمل بعد.",
  },
  shareReviewed: {
    en: "Confirm entries and share Excel",
    fr: "Confirmer et partager le fichier Excel",
    ar: "تأكيد البيانات ومشاركة ملف إكسل",
  },
  cancel: { en: "Cancel", fr: "Annuler", ar: "إلغاء" },
  more: { en: "More", fr: "Plus", ar: "المزيد" },
  backToPhoto: { en: "Back to photo", fr: "Retour à la photo", ar: "العودة إلى الصورة" },
  sheetPreview: { en: "Sheet preview", fr: "Aperçu du tableau", ar: "معاينة الجدول" },
  viewPhoto: { en: "View photo", fr: "Voir la photo", ar: "عرض الصورة" },
  retryAction: { en: "Retry", fr: "Réessayer", ar: "إعادة المحاولة" },
  pcBusy: {
    en: "The PC is busy. Try again shortly.",
    fr: "Le PC est occupé. Réessayez dans un instant.",
    ar: "الحاسوب مشغول. أعد المحاولة بعد قليل.",
  },
  gpuUnavailable: {
    en: "The GPU service is unavailable. Check the PC, then retry.",
    fr: "Le service GPU est indisponible. Vérifiez le PC, puis réessayez.",
    ar: "خدمة معالجة الصور غير متاحة. تحقق من الحاسوب ثم أعد المحاولة.",
  },
  hello: { en: "Hello, teacher.", fr: "Bonjour !", ar: "مرحبًا بك!" },
  welcome: {
    en: "Scan attendance or grades, check every entry and share an Excel file or PDF.",
    fr: "Photographiez vos relevés de notes ou d’absences, vérifiez les données et partagez un fichier Excel ou PDF.",
    ar: "صوّر كشف النقط أو سجل الغياب، وراجع البيانات ثم شاركها بصيغة إكسل أو PDF.",
  },
  start: { en: "Open workspace", fr: "Ouvrir mon espace", ar: "فتح مساحة العمل" },
  workspace: { en: "TEACHER WORKSPACE", fr: "ESPACE ENSEIGNANT", ar: "مساحة الأستاذ" },
  sheets: { en: "Your mark sheets", fr: "Vos relevés de notes", ar: "كشوف النقط" },
  description: {
    en: "Take a photo of your class marks and prepare them for a Massar workbook.",
    fr: "Photographiez les notes de votre classe et préparez-les pour un fichier Massar.",
    ar: "التقط صورة لنقط قسمك وجهّزها لملف مسار.",
  },
  scan: { en: "New scan", fr: "Nouveau scan", ar: "مسح جديد" },
  sample: { en: "Sample class", fr: "Classe exemple", ar: "قسم تجريبي" },
  sampleDescription: {
    en: "Review three example marks and try exporting an Excel file.",
    fr: "Vérifiez trois notes et essayez l’exportation vers Excel.",
    ar: "راجع ثلاث نقط تجريبية وجرّب تصديرها إلى إكسل.",
  },
  openSample: { en: "Open sample class", fr: "Ouvrir la classe exemple", ar: "فتح القسم التجريبي" },
  backWelcome: { en: "Back to welcome", fr: "Retour à l’accueil", ar: "العودة إلى شاشة الترحيب" },
  backWorkspace: { en: "Back to workspace", fr: "Retour à mon espace", ar: "العودة إلى مساحة العمل" },
  review: { en: "Review marks", fr: "Vérifier les notes", ar: "مراجعة النقط" },
  sampleDetails: {
    en: "Sample class · 3 students · marks out of 20",
    fr: "Classe exemple · 3 élèves · notes sur 20",
    ar: "قسم تجريبي · ٣ تلاميذ · النقط على ٢٠",
  },
  student: { en: "Student", fr: "Élève", ar: "التلميذ" },
  markFor: { en: "Mark for student", fr: "Note de l’élève", ar: "نقطة التلميذ" },
  invalidMark: {
    en: "Enter each mark from 0 to 20, with up to two decimal places.",
    fr: "Saisissez une note de 0 à 20 avec deux décimales au maximum.",
    ar: "أدخل نقطة بين ٠ و٢٠ برقمين عشريين على الأكثر.",
  },
  save: {
    en: "Save sample Excel file",
    fr: "Enregistrer le fichier Excel exemple",
    ar: "حفظ ملف إكسل التجريبي",
  },
  share: {
    en: "Share sample Excel file",
    fr: "Partager le fichier Excel exemple",
    ar: "مشاركة ملف إكسل التجريبي",
  },
  savedIOS: {
    en: "Find it in Files under On My iPhone → Mousaaid.",
    fr: "Retrouvez-le dans Fichiers, sous Sur mon iPhone → Mousaaid.",
    ar: "ستجده في تطبيق «الملفات»، ضمن «على الـ iPhone الخاص بي» ثم Mousaaid.",
  },
  scanDescription: {
    en: "Take a photo or choose one from your gallery, then convert it to Excel.",
    fr: "Prenez une photo ou choisissez-en une dans la galerie, puis convertissez-la en Excel.",
    ar: "التقط صورة أو اخترها من المعرض، ثم حوّلها إلى إكسل.",
  },
  workbook: { en: "Massar workbook", fr: "Fichier Massar", ar: "ملف مسار" },
  chooseTemplate: {
    en: "Select the Excel template for your class.",
    fr: "Sélectionnez le modèle Excel de votre classe.",
    ar: "اختر نموذج إكسل الخاص بقسمك.",
  },
  changeWorkbook: { en: "Change workbook", fr: "Changer de fichier", ar: "تغيير الملف" },
  chooseWorkbook: { en: "Choose workbook", fr: "Choisir un fichier", ar: "اختيار ملف" },
  photo: { en: "Mark sheet photo", fr: "Photo du relevé de notes", ar: "صورة كشف النقط" },
  selectedPhoto: { en: "Selected mark sheet", fr: "Relevé de notes sélectionné", ar: "كشف النقط المحدد" },
  takePhoto: { en: "Take a photo", fr: "Prendre une photo", ar: "التقاط صورة" },
  cameraGuide: {
    en: "Fit all four corners inside the frame. Keep the phone parallel to the page.",
    fr: "Placez les quatre coins dans le cadre. Gardez le téléphone parallèle à la feuille.",
    ar: "ضع الزوايا الأربع داخل الإطار وأمسك الهاتف بشكل موازٍ للورقة.",
  },
  cameraLoading: { en: "Starting camera…", fr: "Ouverture de l’appareil photo…", ar: "جارٍ تشغيل الكاميرا…" },
  cameraFailed: {
    en: "The camera couldn’t start.",
    fr: "Impossible d’ouvrir l’appareil photo.",
    ar: "تعذّر تشغيل الكاميرا.",
  },
  captureFailed: {
    en: "The photo couldn’t be taken. Try again.",
    fr: "La photo n’a pas pu être prise. Réessayez.",
    ar: "تعذّر التقاط الصورة. حاول مرة أخرى.",
  },
  capture: { en: "Capture", fr: "Capturer", ar: "التقاط" },
  capturing: { en: "Taking photo…", fr: "Prise de la photo…", ar: "جارٍ التقاط الصورة…" },
  reviewPhoto: { en: "Check the photo", fr: "Vérifier la photo", ar: "مراجعة الصورة" },
  reviewPhotoHint: {
    en: "Make sure the whole sheet is visible and the marks are readable.",
    fr: "Assurez-vous que la feuille est entière et que les notes sont lisibles.",
    ar: "تأكّد من ظهور الورقة كاملةً ومن وضوح النقط.",
  },
  retakePhoto: { en: "Retake", fr: "Reprendre", ar: "إعادة الالتقاط" },
  usePhoto: { en: "Use photo", fr: "Utiliser la photo", ar: "استخدام الصورة" },
  tryCameraAgain: { en: "Restart camera", fr: "Relancer l’appareil photo", ar: "إعادة تشغيل الكاميرا" },
  gallery: { en: "Choose from photos", fr: "Choisir dans la galerie", ar: "اختيار من معرض الصور" },
  inputsSelected: {
    en: "Workbook and photo selected.",
    fr: "Fichier Excel et photo sélectionnés.",
    ar: "تم اختيار ملف إكسل والصورة.",
  },
  recognitionPending: {
    en: "A new Excel file will be created from your photo.",
    fr: "Un nouveau fichier Excel sera créé à partir de votre photo.",
    ar: "سيتم إنشاء ملف إكسل جديد من صورتك.",
  },
  cameraTitle: {
    en: "Camera access needed",
    fr: "Accès à l’appareil photo requis",
    ar: "يلزم السماح باستخدام الكاميرا",
  },
  cameraMessage: {
    en: "Allow camera access in Settings or choose a photo.",
    fr: "Autorisez l’accès dans Réglages ou choisissez une photo.",
    ar: "اسمح بالوصول إلى الكاميرا في الإعدادات أو اختر صورة.",
  },
  sharingUnavailable: {
    en: "File sharing is unavailable on this device.",
    fr: "Le partage de fichiers est indisponible sur cet appareil.",
    ar: "مشاركة الملفات غير متاحة على هذا الجهاز.",
  },
  actionFailed: {
    en: "Could not complete action",
    fr: "Impossible de terminer l’action",
    ar: "تعذّر إتمام العملية",
  },
  retry: {
    en: "Try again or check your device permissions.",
    fr: "Réessayez ou vérifiez les autorisations de votre appareil.",
    ar: "حاول مرة أخرى أو تحقّق من أذونات الجهاز.",
  },
} satisfies Record<string, Record<Language, string>>;

type Formatters = {
  tableSize: (rows: number, columns: number) => string;
  location: (row: number, column: number) => string;
  readTime: (seconds: number) => string;
  saved: (name: string) => string;
};

const formatters: Record<Language, Formatters> = {
  en: {
    tableSize: (r:number,c:number) => `Rows: ${r} · Columns: ${c}`,
    location: (row: number, column: number) => `Row ${row}, column ${column}`,
    readTime: (seconds: number) => `Read in ${seconds.toFixed(1)} s`,
    saved: (name: string) => `Saved ${name}.`,
  },
  fr: {
    tableSize: (r:number,c:number) => `Lignes : ${r} · Colonnes : ${c}`,
    location: (row, column) => `Ligne ${row}, colonne ${column}`,
    readTime: seconds => `Lecture en ${seconds.toFixed(1).replace('.', ',')} s`,
    saved: name => `Fichier ${name} enregistré.`,
  },
  ar: {
    tableSize: (r:number,c:number) => `الصفوف: ${r} · الأعمدة: ${c}`,
    location: (row, column) => `الصف ${row}، العمود ${column}`,
    readTime: seconds => `تمت القراءة في ${isolate(seconds.toFixed(1))} ثانية`,
    saved: name => `تم حفظ الملف ${isolate(name)}.`,
  },
};

type Labels = Record<keyof typeof labels, string>;
export type Messages = Labels & Formatters;

function messages(language: Language): Messages {
  const strings = Object.fromEntries(
    Object.entries(labels).map(([key, text]) => [key, text[language]])
  ) as Labels;
  return { ...strings, ...formatters[language] };
}

export const translations = { en: messages('en'), fr: messages('fr'), ar: messages('ar') };

export function isolate(value: string) {
  return `\u2068${value}\u2069`;
}
