/* GHAYAH-AMALTRACK
 * Firebase Auth + Firestore + Storage. Isi firebaseConfig sebelum menjalankan.
 * Hak admin wajib diberikan dari Firebase Admin SDK (custom claim: admin=true).
 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, signOut, updatePassword } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs, addDoc, query, orderBy, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

const firebaseConfig = {
    apiKey: "AIzaSyAh9sBckrYys0_kEv4XrQCZm3aY1irq8sg",
    authDomain: "ghayah-amaltrack-2627.firebaseapp.com",
    projectId: "ghayah-amaltrack-2627",
    storageBucket: "ghayah-amaltrack-2627.firebasestorage.app",
    messagingSenderId: "314189273948",
    appId: "1:314189273948:web:eb14167fd778d3d2947f99",
    measurementId: "G-8NX0LDTXCE"
  };

const configured = !Object.values(firebaseConfig).some(v => String(v).startsWith('ISI_'));
const $ = id => document.getElementById(id);
const state = { user:null, profile:null, admin:false, readPage:0, target:1, calOffset:0, selectedPhoto:null, pendingGoogle:false };
const app = configured ? initializeApp(firebaseConfig) : null;
const auth = app ? getAuth(app) : null;
const db = app ? getFirestore(app) : null;
const googleProvider = new GoogleAuthProvider();
const TOTAL_PAGES = 604;

function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),3200)}
function showMessage(message){$('auth-message').textContent=message}
function switchAuth(mode){const isLogin=mode==='login';$('login-form').classList.toggle('hidden',!isLogin);$('register-form').classList.toggle('hidden',isLogin);document.querySelectorAll('.auth-tabs .tab').forEach(b=>b.classList.toggle('active',b.dataset.auth===mode));$('auth-title').textContent=isLogin?'LOG-IN':'DAFTAR';$('auth-subtitle').textContent=isLogin?'Masuk untuk melanjutkan perjalanan kebaikanmu.':'Buat akun G-A untuk bergabung.';showMessage('')}
function showView(id){['auth-view','registration-view','app-view'].forEach(v=>$(v).classList.toggle('hidden',v!==id));$('bottom-nav').classList.toggle('hidden',id!=='app-view')}
function showPage(page){document.querySelectorAll('#app-view .page').forEach(p=>p.classList.add('hidden'));const target=$(page+'-page');if(target)target.classList.remove('hidden');document.querySelectorAll('.bottom-nav [data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('side-menu').classList.remove('open');$('menu-scrim').classList.remove('show');if(page==='profile')renderProfile();if(page==='members')renderProgress();if(page==='admin'&&state.admin)loadAdmin();window.scrollTo({top:0,behavior:'smooth'})}
function openMenu(){$('side-menu').classList.add('open');$('menu-scrim').classList.add('show')}
function closeMenu(){$('side-menu').classList.remove('open');$('menu-scrim').classList.remove('show')}
function escapeHTML(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fileAsDataURL(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)})}

async function uploadImage(file, path) {
  if (!file) return '';

  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran foto maksimal 5 MB.');
  }

  const cloudName = 'qgpl70sj';
  const uploadPreset = 'ghayah_amatrack';

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error?.message || 'Upload gambar gagal.'
    );
  }

  return result.secure_url;
}

async function saveProfile(data){await setDoc(doc(db,'members',state.user.uid),{...data,uid:state.user.uid,email:state.user.email,updatedAt:serverTimestamp()},{merge:true});state.profile={...(state.profile||{}),...data}}
async function checkUser(user){state.user=user;const token=await user.getIdTokenResult(true);state.admin=token.claims.admin===true;$('user-chip').textContent=user.email||'';$('admin-nav').classList.toggle('hidden',!state.admin);$('admin-preview-nav').classList.toggle('hidden',(user.email||'').toLowerCase()!=='massfayy107@gmail.com');const snap=await getDoc(doc(db,'members',user.uid));if(snap.exists()){state.profile=snap.data();state.readPage=Number(state.profile.readPage||0);state.target=Number(state.profile.target||1);showView('app-view');showPage('home');loadHome();}else{showView('registration-view');} }

// Auth events
if(!configured){showView('auth-view');showMessage('Konfigurasi Firebase belum diisi. Buka README.md untuk menghubungkan Authentication, Firestore, dan Storage.');}
else onAuthStateChanged(auth,async user=>{
  if(!user){
    state.user=null;
    state.profile=null;
    state.admin=false;
    showView('auth-view');
    return;
  }
  try{
    await checkUser(user);
  }catch(e){
    console.error('LOGIN ERROR:',e);
    toast('Login gagal: '+(e.code||e.message));
  }});

document.querySelectorAll('[data-auth]').forEach(b=>b.addEventListener('click',()=>switchAuth(b.dataset.auth)));
document.querySelectorAll('[data-switch]').forEach(b=>b.addEventListener('click',()=>switchAuth(b.dataset.switch)));
$('login-form').addEventListener('submit', async e => {
  e.preventDefault();

  alert('TOMBOL LOGIN BERHASIL TERDETEKSI');

  if (!configured) {
    alert('Firebase belum dikonfigurasi!');
    return;
  }

  try {
    await signInWithEmailAndPassword(
      auth,
      $('login-email').value.trim(),
      $('login-password').value
    );

    showMessage('');

  } catch (err) {
    showMessage(authError(err));
    alert(err.code || err.message);
  }
});
$('register-form').addEventListener('submit',async e=>{e.preventDefault();if(!configured)return;try{await createUserWith$('EmailAndPassword(auth,$('register-email').value.trim(),$('register-password').value)}catch(err){showMessage(authError(err))}});
async function googleSignIn(){if(!configured)return;try{await signInWithPopup(auth,googleProvider)}catch(err){showMessage(authError(err))}}
$('google-login').addEventListener('click',googleSignIn);$('google-register').addEventListener('click',googleSignIn);
$('admin-login-form').addEventListener('submit',async e=>{e.preventDefault();if(!configured)return;try{const cred=await signInWithEmailAndPassword(auth,$('admin-email').value.trim(),$('admin-password').value);const token=await cred.user.getIdTokenResult(true);if(token.claims.admin!==true){await signOut(auth);showMessage('Akun ini tidak memiliki hak akses admin.')}else{state.admin=true;toast('Login admin berhasil')}}catch(err){showMessage(authError(err))}});
function authError(e){
  console.error('GOOGLE AUTH ERROR:', e);
  const map={
    'auth/invalid-credential':'Email atau password tidak sesuai.',
    'auth/email-already-in-use':'Email sudah terdaftar. Silakan masuk.',
    'auth/weak-password':'Password minimal 8 karakter.',
    'auth/invalid-email':'Format email tidak valid.',
    'auth/popup-closed-by-user':'Jendela Google ditutup sebelum selesai.',
    'auth/network-request-failed':'Koneksi internet bermasalah.',
    'auth/unauthorized-domain':'Domain website belum diizinkan di Firebase.',
    'auth/popup-blocked':'Popup Google diblokir browser.',
    'auth/cancelled-popup-request':'Permintaan popup Google dibatalkan.'
  };
  return map[e.code]||'Kode error: '+e.code+' | '+e.message;
}
// Registration status-specific fields
$('member-status').addEventListener('change',()=>{const v=$('member-status').value;$('ipm-fields').classList.toggle('hidden',v!=='Kader IPM');$('muh-fields').classList.toggle('hidden',v!=='Warga MUH');$('sek-fields').classList.toggle('hidden',v!=='Warga SEK');updateIpmFields()});
$('ipm-level').addEventListener('change',updateIpmFields);$('ipm-school').addEventListener('change',updateIpmFields);
function updateIpmFields(){const isRanting=$('ipm-level').value==='Ranting';$('ipm-school-row').classList.toggle('hidden',!isRanting);$('ipm-custom-wrap').classList.toggle('hidden',isRanting);}
$('profile-photo').addEventListener('change',async e=>{const f=e.target.files[0];if(f){state.selectedPhoto=f;$('photo-preview').src=await fileAsDataURL(f)}});
$('cancel-registration').addEventListener('click',async()=>{if(auth.currentUser)await signOut(auth)});
$('member-form').addEventListener('submit',async e=>{e.preventDefault();if(!state.user||!configured)return;const status=$('member-status').value;if(!status){toast('Pilih status terlebih dahulu.');return}try{let organization='';if(status==='Kader IPM'){organization=$('ipm-level').value==='Ranting'?`${$('ipm-school').value} ${$('ipm-location').value}`:`Pimpinan ${$('ipm-level').value}: ${$('ipm-custom').value}`;}if(status==='Warga MUH')organization=`Pimpinan ${$('muh-level').value}: ${$('muh-name').value}`;if(status==='Warga SEK')organization=`${$('sek-district').value}, ${$('sek-city').value}`;const photoURL=state.selectedPhoto?await uploadImage(state.selectedPhoto,`members/${state.user.uid}/profile`):'';await saveProfile({nickname:$('nickname').value.trim(),fullname:$('fullname').value.trim(),status,organization,gender:$('gender').value,birth:$('birth').value,phone:$('phone').value,bio:$('bio').value,target:Math.max(1,Number($('target').value)||1),readPage:0,photoURL,createdAt:serverTimestamp()});state.readPage=0;state.target=Math.max(1,Number($('target').value)||1);showView('app-view');showPage('home');loadHome();toast('Pendaftaran berhasil. Selamat bergabung!')}catch(err){console.error(err);toast('Pendaftaran gagal: '+err.message)}});

// Home content, replace sample text with verified daily dalil / editorial material.

const RAMADAN_START = '2027-02-08';

function renderDailyVerse() {
  const now = new Date ();
  $('today-date').textContent =
    new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta'
    }).format(now);

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);

  const dateParts = {};
  parts.forEach(p => dateParts[p.type] = p.value);

  const todayUTC = Date.UTC(
    Number(dateParts.year),
    Number(dateParts.month) - 1,
    Number(dateParts.day)
  );

const [startYear, startMonth, startDay] =
  RAMADAN_START.split('-').map(Number);

const startUTC = Date.UTC(
  startYear,
  startMonth - 1,
  startDay
);  const ramadanDay =
    Math.floor((todayUTC - startUTC) / 86400000) + 1;

  if (ramadanDay < 1) {
    $('verse-arabic').textContent = 'رَمَضَانُ قَرِيبٌ';
    $('verse-translation').textContent =
      'Materi One Day One Ayat/Hadits Ramadan 1448 H segera dimulai.';
    $('verse-source').textContent =
      'Sampai berjumpa pada 1 Ramadan 1448 H.';
    return;
  }

  if (ramadanDay > 29) {
    $('verse-arabic').textContent = 'تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ';
    $('verse-translation').textContent =
      'Rangkaian materi Ramadan 1448 H telah selesai. Mari lanjutkan kebiasaan baik.';
    $('verse-source').textContent =
      'Terima kasih telah bertumbuh bersama GHAYAH-AMALTRACK.';
    return;
  }

  const verse = verses[ramadanDay - 1];

  if (!verse) {
    $('verse-arabic').textContent = 'بِسْمِ اللَّهِ';
    $('verse-translation').textContent =
      `Materi hari ke-${ramadanDay} sedang disiapkan.`;
    $('verse-source').textContent =
      'One Day One Ayat/Hadits — Ramadan 1448 H';
    return;
  }

  $('verse-arabic').textContent = verse.ar;
  $('verse-translation').textContent = verse.id;
  $('verse-source').textContent = 'Sumber: ' + verse.src;
}

const verses = [

  // HARI 1 — AL-QUR'AN
  {
    ar: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِنْ قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ',
    id: '“Wahai orang-orang yang beriman! Diwajibkan atas kamu berpuasa sebagaimana diwajibkan atas orang sebelum kamu agar kamu bertakwa.”',
    src: 'QS. Al-Baqarah: 183'
  },

  // HARI 2 — HADITS
  {
    ar: 'الصِّيَامُ جُنَّةٌ',
    id: '“Puasa adalah perisai.”',
    src: 'HR. Sahih al-Bukhari no. 1894 dan Sahih Muslim no. 1151'
  },

  // HARI 3 — AL-QUR'AN
  {
    ar: 'شَهْرُ رَمَضَانَ الَّذِي أُنْزِلَ فِيهِ الْقُرْآنُ هُدًى لِلنَّاسِ وَبَيِّنَاتٍ مِنَ الْهُدَىٰ وَالْفُرْقَانِ فَمَنْ شَهِدَ مِنْكُمُ الشَّهْرَ فَلْيَصُمْهُ وَمَنْ كَانَ مَرِيضًا أَوْ عَلَىٰ سَفَرٍ فَعِدَّةٌ مِنْ أَيَّامٍ أُخَرَ يُرِيدُ اللَّهُ بِكُمُ الْيُسْرَ وَلَا يُرِيدُ بِكُمُ الْعُسْرَ وَلِتُكْمِلُوا الْعِدَّةَ وَلِتُكَبِّرُوا اللَّهَ عَلَىٰ مَا هَدَاكُمْ وَلَعَلَّكُمْ تَشْكُرُونَ',
id: `“Bulan Ramadan adalah (bulan) yang di dalamnya diturunkan Al-Qur’an sebagai petunjuk bagi manusia dan penjelasan-penjelasan mengenai petunjuk itu serta pembeda (antara yang benar dan yang batil). Karena itu, siapa di antara kamu hadir (di negeri tempat tinggalnya) pada bulan itu, maka berpuasalah. Siapa yang sakit atau dalam perjalanan (lalu tidak berpuasa), maka (wajib menggantinya) sebanyak hari yang ditinggalkannya itu pada hari-hari yang lain.
Allah menghendaki kemudahan bagimu dan tidak menghendaki kesukaran. Hendaklah kamu mencukupkan bilangannya dan mengagungkan Allah atas petunjuk-Nya yang diberikan kepadamu agar kamu bersyukur.”`,    src: 'QS. Al-Baqarah: 185'
  },

  // HARI 4 — HADITS
  {
    ar: 'مَنْ صَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ',
    id: '“Barang siapa berpuasa Ramadan karena iman dan mengharap pahala, niscaya diampuni dosa-dosanya yang telah lalu.”',
    src: 'HR. Sahih al-Bukhari no. 38 dan Sahih Muslim no. 760'
  },

  // HARI 5 — AL-QUR'AN
  {
    ar: 'إِنَّا أَنْزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ ۝ وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ ۝ لَيْلَةُ الْقَدْرِ خَيْرٌ مِنْ أَلْفِ شَهْرٍ',
    id: '“Sesungguhnya Kami telah menurunkannya (Al-Qur’an) pada malam kemuliaan. Dan tahukah kamu apakah malam kemuliaan itu? Malam kemuliaan itu lebih baik daripada seribu bulan.”',
    src: 'QS. Al-Qadr: 1–3'
  },

  // HARI 6 — HADITS
  {
    ar: 'مَنْ قَامَ رَمَضَانَ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ',
    id: '“Barang siapa mengerjakan salat malam pada bulan Ramadan karena iman dan mengharap pahala, niscaya diampuni dosa-dosanya yang telah lalu.”',
    src: 'HR. Sahih al-Bukhari no. 2009 dan Sahih Muslim no. 759'
  },

  // HARI 7 — AL-QUR'AN
  {
    ar: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ ۖ فَلْيَسْتَجِيبُوا لِي وَلْيُؤْمِنُوا بِي لَعَلَّهُمْ يَرْشُدُونَ',
    id: '“Apabila hamba-hamba-Ku bertanya kepadamu (Muhammad) tentang Aku, sesungguhnya Aku dekat. Aku mengabulkan permohonan orang yang berdoa apabila dia berdoa kepada-Ku. Hendaklah mereka memenuhi perintah-Ku dan beriman kepada-Ku agar mereka memperoleh kebenaran.”',
    src: 'QS. Al-Baqarah: 186'
  },

  // HARI 8 — HADITS
  {
    ar: 'إِنَّ فِي الْجَنَّةِ بَابًا يُقَالُ لَهُ الرَّيَّانُ يَدْخُلُ مِنْهُ الصَّائِمُونَ يَوْمَ الْقِيَامَةِ',
    id: '“Sesungguhnya di surga terdapat sebuah pintu yang disebut Ar-Rayyan. Orang-orang yang berpuasa akan masuk melalui pintu itu pada hari kiamat.”',
    src: 'HR. Sahih al-Bukhari no. 1896 dan Sahih Muslim no. 1152'
  },

  // HARI 9 — AL-QUR'AN
  {
    ar: 'وَكُلُوا وَاشْرَبُوا حَتَّىٰ يَتَبَيَّنَ لَكُمُ الْخَيْطُ الْأَبْيَضُ مِنَ الْخَيْطِ الْأَسْوَدِ مِنَ الْفَجْرِ ۖ ثُمَّ أَتِمُّوا الصِّيَامَ إِلَى اللَّيْلِ',
    id: '“Makan dan minumlah hingga jelas bagimu (perbedaan) antara benang putih dan benang hitam, yaitu fajar. Kemudian sempurnakanlah puasa sampai (datang) malam.”',
    src: 'QS. Al-Baqarah: 187 (kutipan bagian ayat)'
  },

  // HARI 10 — HADITS
  {
    ar: 'يَتْرُكُ طَعَامَهُ وَشَرَابَهُ وَشَهْوَتَهُ مِنْ أَجْلِي',
    id: '“Ia meninggalkan makanan, minuman, dan syahwatnya karena Aku.”',
    src: 'HR. Sahih al-Bukhari no. 1894 (bagian dari hadits qudsi tentang puasa)'
  },

  // HARI 11 — AL-QUR'AN
  {
    ar: 'إِنَّا أَنْزَلْنَاهُ فِي لَيْلَةٍ مُبَارَكَةٍ إِنَّا كُنَّا مُنْذِرِينَ ۝ فِيهَا يُفْرَقُ كُلُّ أَمْرٍ حَكِيمٍ',
    id: '“Sesungguhnya Kami menurunkannya pada suatu malam yang diberkahi. Sungguh, Kamilah yang memberi peringatan. Pada malam itu dijelaskan segala urusan yang penuh hikmah.”',
    src: 'QS. Ad-Dukhan: 3–4'
  },

  // HARI 12 — HADITS
  {
    ar: 'كَانَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ أَجْوَدَ النَّاسِ وَكَانَ أَجْوَدُ مَا يَكُونُ فِي رَمَضَانَ',
    id: '“Rasulullah ﷺ adalah orang yang paling dermawan, dan beliau lebih dermawan lagi pada bulan Ramadan.”',
    src: 'HR. Sahih al-Bukhari no. 6 dan Sahih Muslim no. 2308'
  },

  // HARI 13 — AL-QUR'AN
  {
    ar: 'مَثَلُ الَّذِينَ يُنْفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ أَنْبَتَتْ سَبْعَ سَنَابِلَ فِي كُلِّ سُنْبُلَةٍ مِائَةُ حَبَّةٍ وَاللَّهُ يُضَاعِفُ لِمَنْ يَشَاءُ وَاللَّهُ وَاسِعٌ عَلِيمٌ',
    id: '“Perumpamaan orang yang menginfakkan hartanya di jalan Allah seperti sebutir biji yang menumbuhkan tujuh tangkai, pada setiap tangkai ada seratus biji. Allah melipatgandakan bagi siapa yang Dia kehendaki. Allah Mahaluas lagi Maha Mengetahui.”',
    src: 'QS. Al-Baqarah: 261'
  },

  // HARI 14 — HADITS
  {
    ar: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    id: '“Sebaik-baik kalian adalah orang yang belajar Al-Qur’an dan mengajarkannya.”',
    src: 'HR. Sahih al-Bukhari no. 5027'
  },

  // HARI 15 — AL-QUR'AN
  {
    ar: 'الَّذِينَ يُنْفِقُونَ فِي السَّرَّاءِ وَالضَّرَّاءِ وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ',
    id: '“(Yaitu) orang-orang yang berinfak, baik di waktu lapang maupun sempit, orang-orang yang menahan amarahnya dan memaafkan (kesalahan) orang lain. Allah mencintai orang-orang yang berbuat kebaikan.”',
    src: 'QS. Ali Imran: 134'
  },


  // HARI 16 — HADITS
  {
    ar: 'لَا يَزَالُ النَّاسُ بِخَيْرٍ مَا عَجَّلُوا الْفِطْرَ',
    id: '“Manusia senantiasa berada dalam kebaikan selama mereka menyegerakan berbuka puasa.”',
    src: 'HR. Sahih al-Bukhari no. 1957 dan Sahih Muslim no. 1098'
  },

  // HARI 17 — AL-QUR'AN
  {
    ar: 'إِنَّمَا يُوَفَّى الصَّابِرُونَ أَجْرَهُمْ بِغَيْرِ حِسَابٍ',
    id: '“Sesungguhnya hanya orang-orang yang bersabarlah yang disempurnakan pahalanya tanpa batas.”',
    src: 'QS. Az-Zumar: 10'
  },

  // HARI 18 — HADITS
  {
    ar: 'مَنْ قَامَ لَيْلَةَ الْقَدْرِ إِيمَانًا وَاحْتِسَابًا غُفِرَ لَهُ مَا تَقَدَّمَ مِنْ ذَنْبِهِ',
    id: '“Barang siapa melaksanakan salat pada malam Lailatulqadar karena iman dan mengharap pahala, niscaya diampuni dosa-dosanya yang telah lalu.”',
    src: 'HR. Sahih al-Bukhari no. 1901 dan Sahih Muslim no. 760'
  },

  // HARI 19 — AL-QUR'AN
  {
    ar: 'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ وَإِنَّهَا لَكَبِيرَةٌ إِلَّا عَلَى الْخَاشِعِينَ',
    id: '“Mohonlah pertolongan (kepada Allah) dengan sabar dan salat. Sesungguhnya (salat) itu benar-benar berat, kecuali bagi orang-orang yang khusyuk.”',
    src: 'QS. Al-Baqarah: 45'
  },

  // HARI 20 — HADITS
  {
    ar: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
    id: '“Ya Allah, sesungguhnya Engkau Maha Pemaaf, Engkau mencintai pemberian maaf, maka maafkanlah aku.”',
    src: 'HR. At-Tirmidzi no. 3513'
  },

  // HARI 21 — AL-QUR'AN
  {
    ar: 'اتْلُ مَا أُوحِيَ إِلَيْكَ مِنَ الْكِتَابِ وَأَقِمِ الصَّلَاةَ إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنْكَرِ وَلَذِكْرُ اللَّهِ أَكْبَرُ وَاللَّهُ يَعْلَمُ مَا تَصْنَعُونَ',
    id: '“Bacalah Kitab (Al-Qur’an) yang telah diwahyukan kepadamu (Muhammad) dan laksanakanlah salat. Sesungguhnya salat itu mencegah dari (perbuatan) keji dan mungkar. Dan (ketahuilah) mengingat Allah (salat) itu lebih besar (keutamaannya). Allah mengetahui apa yang kamu kerjakan.”',
    src: 'QS. Al-Ankabut: 45'
  },

  // HARI 22 — HADITS
  {
    ar: 'عَجَبًا لِأَمْرِ الْمُؤْمِنِ إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ',
    id: '“Sungguh menakjubkan perkara seorang mukmin. Sesungguhnya seluruh urusannya adalah kebaikan.”',
    src: 'HR. Sahih Muslim no. 2999'
  },

  // HARI 23 — AL-QUR'AN
  {
    ar: 'فَاصْبِرْ صَبْرًا جَمِيلًا',
    id: '“Maka bersabarlah engkau (Muhammad) dengan kesabaran yang baik.”',
    src: 'QS. Al-Ma’arij: 5'
  },

  // HARI 24 — HADITS
  {
    ar: 'أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    id: '“Amalan yang paling dicintai Allah adalah amalan yang dilakukan secara terus-menerus meskipun sedikit.”',
    src: 'HR. Sahih al-Bukhari no. 6464 dan Sahih Muslim no. 783'
  },

  // HARI 25 — AL-QUR'AN
  {
    ar: 'مَنْ عَمِلَ صَالِحًا مِنْ ذَكَرٍ أَوْ أُنْثَىٰ وَهُوَ مُؤْمِنٌ فَلَنُحْيِيَنَّهُ حَيَاةً طَيِّبَةً وَلَنَجْزِيَنَّهُمْ أَجْرَهُمْ بِأَحْسَنِ مَا كَانُوا يَعْمَلُونَ',
    id: '“Siapa yang mengerjakan kebajikan, baik laki-laki maupun perempuan, dalam keadaan beriman, pasti akan Kami berikan kepadanya kehidupan yang baik dan akan Kami beri balasan dengan pahala yang lebih baik daripada apa yang selalu mereka kerjakan.”',
    src: 'QS. An-Nahl: 97'
  },

  // HARI 26 — HADITS
  {
    ar: 'كُلُّ مَعْرُوفٍ صَدَقَةٌ',
    id: '“Setiap perbuatan baik adalah sedekah.”',
    src: 'HR. Sahih al-Bukhari no. 6021 dan Sahih Muslim no. 1005'
  },

  // HARI 27 — AL-QUR'AN
  {
    ar: 'وَلِكُلٍّ وِجْهَةٌ هُوَ مُوَلِّيهَا فَاسْتَبِقُوا الْخَيْرَاتِ أَيْنَ مَا تَكُونُوا يَأْتِ بِكُمُ اللَّهُ جَمِيعًا إِنَّ اللَّهَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    id: '“Bagi setiap umat ada kiblat yang dia menghadap ke arahnya. Maka berlomba-lombalah kamu dalam berbagai kebaikan. Di mana saja kamu berada, pasti Allah akan mengumpulkan kamu semuanya. Sungguh, Allah Mahakuasa atas segala sesuatu.”',
    src: 'QS. Al-Baqarah: 148'
  },

  // HARI 28 — HADITS
  {
    ar: 'اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا وَخَالِقِ النَّاسَ بِخُلُقٍ حَسَنٍ',
    id: '“Bertakwalah kepada Allah di mana pun engkau berada. Iringilah keburukan dengan kebaikan, niscaya kebaikan itu menghapusnya. Dan pergaulilah manusia dengan akhlak yang baik.”',
    src: 'HR. At-Tirmidzi no. 1987'
  },

  // HARI 29 — AL-QUR'AN
  {
    ar: 'وَاعْبُدْ رَبَّكَ حَتَّىٰ يَأْتِيَكَ الْيَقِينُ',
    id: '“Dan sembahlah Tuhanmu sampai datang kepadamu kepastian (kematian).”',
    src: 'QS. Al-Hijr: 99'
  }
];

function loadHome(){
  renderDailyVerse();
  renderCalendar();
  renderReading();
  loadPrayers();
  loadPosts();
  tickClock();
  setInterval(tickClock,1000);
}

function tickClock() {
  const el = $('live-clock');
  if (!el) return;
  el.textContent = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta'
  }).format(new Date());
}
function renderReading(){$('amalan-content').innerHTML=[['1. Memperbanyak sedekah','Sedekah merupakan amalan yang utama.'],['2. Membaca Al-Qur’an','Membiasakan tilawah dan tadabbur Al-Qur’an.'],['3. Shalat Tarawih','Menjaga shalat malam di bulan Ramadan.'],['4. I’tikaf pada sepuluh hari terakhir','Menghidupkan malam-malam terakhir Ramadan.'],['5. Memperbanyak dzikir dan doa','Memperbanyak istighfar dan doa kebaikan.']].map(x=>`<article class="reading-item"><h3>${x[0]}</h3><p>${x[1]}</p></article>`).join('');$('dua-content').innerHTML=[['Doa berbuka puasa','ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ','Telah hilang rasa haus, urat-urat telah basah, dan pahala telah tetap, insyaallah.'],['Doa memohon kebaikan','رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً','Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat.']].map(x=>`<article class="reading-item"><h3>${x[0]}</h3><p class="arabic">${x[1]}</p><p>${x[2]}</p></article>`).join('');$('program-content').innerHTML=['TARGET RAMADHAN — Menguatkan budaya tilawah dan saling mengingatkan kebaikan.','ONE DAY, ONE JUZ PROGRAM — Membiasakan membaca Al-Qur’an setiap hari.','RAMADHAN CHARITY — Berbagi kepada masyarakat yang membutuhkan.','SHARING RAMADHAN — Kajian dan kegiatan bersama.','MUSLIM YOUTH TALK — Diskusi keislaman dan kemasyarakatan.','MEMBER’S MISSION — Target kebaikan untuk setiap anggota.'].map((x,i)=>`<article class="reading-item"><h3>${i+1}. ${x.split(' — ')[0]}</h3><p>${x.split(' — ')[1]||''}</p></article>`).join('')}
async function loadPrayers(){const box=$('prayer-list');let lat=-6.2,lon=106.8167,place='Jakarta (default)';try{if(navigator.geolocation){const pos=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{timeout:5000}));lat=pos.coords.latitude;lon=pos.coords.longitude;place='Lokasi perangkat'}}catch{}$('prayer-location').textContent=place;try{const date=new Date();const url=`https://api.aladhan.com/v1/timings/${date.getDate()}-${date.getMonth()+1}-${date.getFullYear()}?latitude=${lat}&longitude=${lon}&method=3`;const res=await fetch(url);const json=await res.json();if(json.code!==200)throw Error('API');const t=json.data.timings;const keys=[['SUBUH','Fajr'],['TERBIT','Sunrise'],['DZUHUR','Dhuhr'],['ASHAR','Asr'],['MAGHRIB','Maghrib'],["ISYA'",'Isha']];const current=new Date().toTimeString().slice(0,5);let active=-1;keys.forEach(([,k],i)=>{const tm=t[k].slice(0,5);if(current>=tm)active=i});box.innerHTML=keys.map(([name,key],i)=>`<div class="prayer-item ${i===active?'current':i<active?'past':''}"><span>${name}</span><span>${t[key].slice(0,5)}</span></div>`).join('')}catch{box.innerHTML='<p class="muted">Jadwal belum dapat dimuat. Periksa koneksi internet.</p>'}}
function getHijriParts(date){const f=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'Asia/Jakarta'});const p={};f.formatToParts(date).forEach(x=>p[x.type]=x.value);return {day:+p.day,month:+p.month,year:+p.year}}
function renderCalendar(){const base=new Date();base.setDate(1);base.setMonth(base.getMonth()+state.calOffset);const year=base.getFullYear(),month=base.getMonth();const first=new Date(year,month,1).getDay();const days=new Date(year,month+1,0).getDate();$('calendar-month').textContent=new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric'}).format(base);$('hijri-year').textContent=getHijriParts(base).year+' H';let html=['AHAD','SENIN','SELASA','RABU','KAMIS',"JUM'AT",'SABTU'].map(d=>`<div class="calendar-cell head">${d.slice(0,3)}</div>`).join('');for(let i=0;i<first;i++)html+='<div></div>';for(let d=1;d<=days;d++){const date=new Date(year,month,d);const hijri=getHijriParts(date);const today=new Date();const isToday=date.toDateString()===today.toDateString();const past=date<new Date(today.getFullYear(),today.getMonth(),today.getDate());html+=`<div class="calendar-cell ${isToday?'today':''} ${past?'past':''}" title="${d} ${$('calendar-month').textContent}">${hijri.day}</div>`}$('calendar-grid').innerHTML=html}
$('cal-prev').addEventListener('click',()=>{state.calOffset--;renderCalendar()});$('cal-next').addEventListener('click',()=>{state.calOffset++;renderCalendar()});
async function loadPosts(){if(!db)return;try{const snap=await getDocs(query(collection(db,'posts'),orderBy('createdAt','desc')));$('posts-grid').innerHTML=snap.docs.map(d=>{const p=d.data();return `<article class="post-card"><img src="${escapeHTML(p.imageURL)}" alt="${escapeHTML(p.title)}"><h3>${escapeHTML(p.title)}</h3><div class="post-meta">${escapeHTML(p.location||'')} • ${escapeHTML(p.date||'')}</div><p>${escapeHTML(p.description||'')}</p></article>`}).join('')||'<p class="muted">Belum ada dokumentasi kegiatan.</p>'}catch(e){console.warn(e)}}

// Member progress
function renderProgress(){const total=TOTAL_PAGES*state.target,read=Math.min(total,Math.max(0,state.readPage)),remaining=Math.max(0,total-read),percent=total?Math.round(read/total*100):0;$('target-count').textContent=state.target;$('read-count').textContent=`${read} / ${total}`;$('remaining-count').textContent=remaining;$('progress-percent').textContent=percent+'%';$('legend-read').textContent=read;$('legend-remain').textContent=remaining;$('donut').style.background=`conic-gradient(#087c4a ${percent}%,#eac318 ${percent}% 100%)`;$('read-page').max=total;$('read-page').value=state.readPage;const perDay=20;const days=Math.ceil(remaining/perDay);$('finish-estimate').textContent=remaining===0?'Alhamdulillah, target khataman telah tercapai!':`Jika membaca ${perDay} halaman per hari, estimasi selesai sekitar ${days} hari lagi.`}
$('progress-form').addEventListener('submit',async e=>{e.preventDefault();const page=Number($('read-page').value);const max=TOTAL_PAGES*state.target;if(page<0||page>max){toast(`Masukkan angka 0 sampai ${max}.`);return}try{state.readPage=page;await updateDoc(doc(db,'members',state.user.uid),{readPage:page,progressUpdatedAt:serverTimestamp()});renderProgress();toast('Progres tilawah berhasil disimpan.')}catch(err){toast('Gagal menyimpan progres: '+err.message)}});

// Profile and edit
function honorific(){const s=state.profile?.status||'';return s==='Kader IPM'?(state.profile.gender==='Perempuan'?'Ipmawati':'Ipmawan'):(state.profile.gender==='Perempuan'?'Saudari':'Saudara')}
function renderProfile(){const p=state.profile||{};$('profile-avatar').src=p.photoURL||'';$('profile-display-name').textContent=`${honorific()} ${p.nickname||''}`;$('profile-bio').textContent=p.bio||'Belum ada bio.';const rows=[['Nama Lengkap',p.fullname],['Email',state.user?.email],['Status',p.status],['Pimpinan / Wilayah',p.organization],['Jenis Kelamin',p.gender],['Tempat / Tanggal Lahir',p.birth],['Nomor Telepon',p.phone],['Target Khataman',`${p.target||1} kali`]];$('profile-data').innerHTML=rows.map(([k,v])=>`<div class="data-item"><small>${k}</small><strong>${escapeHTML(v||'—')}</strong></div>`).join('')}
$('edit-profile').addEventListener('click',()=>{const p=state.profile||{};$('edit-nickname').value=p.nickname||'';$('edit-phone').value=p.phone||'';$('edit-bio').value=p.bio||'';$('edit-password').value='';$('edit-dialog').showModal()});
$('edit-form').addEventListener('submit',async e=>{e.preventDefault();try{const data={nickname:$('edit-nickname').value.trim(),phone:$('edit-phone').value.trim(),bio:$('edit-bio').value.trim()};const file=$('edit-photo').files[0];if(file)data.photoURL=await uploadImage(file,`members/${state.user.uid}/profile`);await saveProfile(data);const pw=$('edit-password').value;if(pw)await updatePassword(state.user,pw);$('edit-dialog').close();renderProfile();toast('Profil berhasil diperbarui.')}catch(err){toast('Tidak dapat menyimpan: '+err.message)}});
$('help-button').addEventListener('click',()=>toast('Hubungi pengelola GHAYAH-AMALTRACK untuk bantuan.'));
async function logout(){if(auth)await signOut(auth);closeMenu();showView('auth-view');switchAuth('login')}
$('logout-button').addEventListener('click',logout);$('switch-account').addEventListener('click',logout);$('menu-logout').addEventListener('click',e=>{e.preventDefault();logout()});$('menu-switch').addEventListener('click',e=>{e.preventDefault();logout()});

// Admin dashboard. Members are readable only by admin according to Firestore rules.
async function loadAdmin(){if(!state.admin)return;try{const snap=await getDocs(collection(db,'members'));const members=snap.docs.map(d=>d.data());$('admin-member-count').textContent=members.length;$('admin-target-count').textContent=members.reduce((a,m)=>a+Number(m.target||1),0);$('admin-members-table').innerHTML=members.map((m,i)=>{const total=TOTAL_PAGES*Number(m.target||1),read=Number(m.readPage||0);return `<tr><td>${i+1}</td><td>${escapeHTML(m.fullname||m.nickname||'—')}</td><td>${escapeHTML(m.status||'—')}</td><td>${m.target||1}</td><td>${read}</td><td>${Math.max(0,total-read)}</td></tr>`}).join('')}catch(e){toast('Gagal memuat rekap admin: '+e.message)}}
$('post-form').addEventListener('submit',async e=>{e.preventDefault();if(!state.admin){toast('Akses ditolak.');return}const file=$('post-image').files[0];if(!file)return;try{const imageURL=await uploadImage(file,`posts/${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi,'_')}`);await addDoc(collection(db,'posts'),{title:$('post-title').value,location:$('post-location').value,date:$('post-date').value,description:$('post-description').value,imageURL,createdBy:state.user.uid,createdAt:serverTimestamp()});e.target.reset();await loadPosts();toast('Postingan berhasil ditambahkan.')}catch(err){toast('Upload gagal: '+err.message)}});
$('export-members').addEventListener('click',async()=>{if(!state.admin)return;try{const snap=await getDocs(collection(db,'members'));const rows=[['Nama','Email','Status','Target','Halaman Terbaca','Sisa'],...snap.docs.map(d=>{const m=d.data(),total=604*Number(m.target||1);return [m.fullname,m.email,m.status,m.target,m.readPage,Math.max(0,total-Number(m.readPage||0))]})];const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='rekap-ghayah-amaltrack.csv';a.click();URL.revokeObjectURL(a.href)}catch(e){toast('Ekspor gagal: '+e.message)}});

// Navigation and scroll links
document.querySelectorAll('.bottom-nav [data-page]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
document.querySelectorAll('.side-menu [data-page]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();showPage(a.dataset.page)}));document.querySelectorAll('[data-scroll]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();closeMenu();showPage('home');setTimeout(()=>document.getElementById(a.dataset.scroll)?.scrollIntoView({behavior:'smooth',block:'start'}),100)}));
$('menu-toggle').addEventListener('click',openMenu);$('menu-close').addEventListener('click',closeMenu);$('menu-scrim').addEventListener('click',closeMenu);


// GHAYAH-AMALTRACK PWA SERVICE WORKER
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(registration => {
        console.log(
          'GHAYAH-AMALTRACK PWA aktif:',
          registration.scope
        );
      })
      .catch(error => {
        console.error(
          'PWA gagal diaktifkan:',
          error
        );
      });
  });
}
