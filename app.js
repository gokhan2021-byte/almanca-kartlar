(function () {
  'use strict';

  var SRS = window.SRS;
  var ANAHTAR = 'almanca-kartlar:v1';
  var DESTELER = [
    { id: 'a1', ad: 'A1', alt: 'Başlangıç' },
    { id: 'a2', ad: 'A2', alt: 'Temel' },
    { id: 'b1', ad: 'B1', alt: 'Orta' },
    { id: 'b2', ad: 'B2', alt: 'Orta üstü' },
    { id: 'akk', ad: 'Akk/Dat', alt: 'Fiiller: hangi hal?', baslik: 'Akk / Dat', birim: 'fiil', tur: 'hal' },
    { id: 'perf', ad: 'Perfekt', alt: 'Fiiller: regelmäßig mi?', baslik: 'Perfekt', birim: 'fiil', tur: 'perfekt' }
  ];
  var DURUM = { A: 'Akkusativ', D: 'Dativ', AD: 'Akkusativ + Dativ', G: 'Genitiv', AG: 'Akkusativ + Genitiv' };
  var TUR = { r: 'regelmäßig', u: 'unregelmäßig', k: 'unregelmäßig (gemischt)' };
  var ACIKLAMA = 'Büyük yazı: fiilin edatsız nesnesinin hali. Böyle bir nesnesi yoksa edattan sonraki hal. jdm. = birine (Dativ), jdn. = birini (Akkusativ), etw. = bir şey.';
  // Yazımı düzeltilen kelimeler eski kimliğini korur, ilerleme silinmesin
  var ESKI_KIMLIK = {
    'a1:wehtun': 'a1:weh tun',
    'b2:sich auswirken': 'b2:auswirken',
    'b2:sich befassen': 'b2:befassen',
    'b2:sich erstrecken': 'b2:erstrecken',
    'b2:sich sträuben': 'b2:sträuben',
    'b2:sich vergegenwärtigen': 'b2:vergegenwärtigen'
  };
  function deste(id) { return DESTELER.filter(function (d) { return d.id === id; })[0]; }
  function desteAdi(id) { return deste(id).baslik || deste(id).ad; }
  function birim(id) { return deste(id).birim || 'kelime'; }
  var ekran = document.getElementById('ekran');

  /* ---------- Kelimeler ---------- */

  function ayristir(metin, desteId) {
    return metin.split('\n').filter(Boolean).map(function (satir) {
      var p = satir.split('|');
      var id = desteId + ':' + p[0];
      return { id: ESKI_KIMLIK[id] || id, kelime: p[0], ek: p[1], tr: p[2], ornek: p[3] };
    });
  }

  var fiiller = (window.FIILLER || '').split('\n').filter(Boolean).map(function (satir) {
    var p = satir.split('|');
    return { kelime: p[0], seviye: p[1], durum: p[2], kalip: p[3], durumOrnek: p[4], tr: p[5], perfekt: p[6], perfektTur: p[7], perfektOrnek: p[8], not: p[9] };
  });

  function fiilKartlari(desteId) {
    return fiiller.filter(function (f) { return desteId === 'perf' || f.durum !== 'N'; }).map(function (f) {
      var k = { id: desteId + ':' + f.kelime, ornek: desteId === 'perf' ? f.perfektOrnek : f.durumOrnek };
      Object.keys(f).forEach(function (a) { k[a] = f[a]; });
      return k;
    });
  }

  // Yeni kelimeler karışık sırada gelsin ama sıra her açılışta aynı kalsın
  function karistir(liste, tohum) {
    var a = liste.slice();
    var x = tohum;
    for (var i = a.length - 1; i > 0; i--) {
      x = (x * 48271) % 2147483647;
      var j = x % (i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  var kelimeler = {};
  var yeniSira = {};
  DESTELER.forEach(function (d, i) {
    if (d.tur) {
      // Fiiller A1'den B2'ye gelir, her seviyenin içi karışıktır
      kelimeler[d.id] = fiilKartlari(d.id);
      yeniSira[d.id] = ['a1', 'a2', 'b1', 'b2'].reduce(function (sira, s, j) {
        return sira.concat(karistir(kelimeler[d.id].filter(function (k) { return k.seviye === s; }), 2003 + 10 * i + j));
      }, []);
    } else {
      kelimeler[d.id] = ayristir((window.DECKS || {})[d.id] || '', d.id);
      yeniSira[d.id] = karistir(kelimeler[d.id], 1009 + i);
    }
  });

  /* ---------- Kayıt ---------- */

  function bosVeri() {
    return { kartlar: {}, gunluk: { gun: 0, yeni: {}, ek: {} }, ayar: { yeniSayisi: 20 } };
  }

  function oku() {
    var ham = null;
    try {
      ham = localStorage.getItem(ANAHTAR);
      var v = JSON.parse(ham);
      if (v && v.kartlar) return v;
    } catch (e) {
      // Bozuk kayıt silinmesin, kenara alınsın
      try { if (ham) localStorage.setItem(ANAHTAR + ':bozuk', ham); } catch (e2) {}
    }
    return bosVeri();
  }

  var veri = oku();
  var kayitHatasi = false;

  function kaydet() {
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify(veri));
      kayitHatasi = false;
    } catch (e) {
      kayitHatasi = true;
    }
  }

  function bugun() { return SRS.gunNo(new Date()); }

  function gunluk() {
    if (veri.gunluk.gun !== bugun()) veri.gunluk = { gun: bugun(), yeni: {}, ek: {} };
    return veri.gunluk;
  }

  function siradakiler(deste) {
    var g = bugun();
    var gl = gunluk();
    var tekrar = yeniSira[deste].filter(function (k) {
      var s = veri.kartlar[k.id];
      return s && s.d <= g;
    }).sort(function (a, b) { return veri.kartlar[a.id].d - veri.kartlar[b.id].d; });
    var hak = Math.max(0, veri.ayar.yeniSayisi + (gl.ek[deste] || 0) - (gl.yeni[deste] || 0));
    var yeni = yeniSira[deste].filter(function (k) { return !veri.kartlar[k.id]; }).slice(0, hak);
    return { tekrar: tekrar, yeni: yeni };
  }

  function gorulen(deste) {
    return kelimeler[deste].filter(function (k) { return veri.kartlar[k.id]; }).length;
  }

  /* ---------- Yardımcılar ---------- */

  function el(etiket, ozellik) {
    var e = document.createElement(etiket);
    if (ozellik) {
      Object.keys(ozellik).forEach(function (a) {
        if (a === 'onclick' || a === 'oninput' || a === 'onchange') e[a] = ozellik[a];
        else e.setAttribute(a, ozellik[a]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    }
    return e;
  }

  function goster() {
    ekran.textContent = '';
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) ekran.appendChild(arguments[i]);
    window.scrollTo(0, 0);
  }

  function artikelSinifi(kelime) {
    var m = /^(der|die|das) /.exec(kelime);
    return m ? ' ' + m[1] : '';
  }

  function seviyeEtiketi(seviye) {
    return el('span', { class: 'etiket' }, seviye.toUpperCase());
  }

  function kartIcerigi(tur, kart, acik) {
    var parcalar = [];
    if (!tur) {
      parcalar.push(el('div', { class: 'kelime' + artikelSinifi(kart.kelime), lang: 'de' }, kart.kelime));
      if (!acik) return parcalar;
      if (kart.ek) parcalar.push(el('div', { class: 'ek', lang: 'de' }, kart.ek));
      parcalar.push(el('hr'), el('div', { class: 'anlam' }, kart.tr), el('div', { class: 'ornek', lang: 'de' }, kart.ornek));
      return parcalar;
    }
    parcalar.push(seviyeEtiketi(kart.seviye), el('div', { class: 'kelime', lang: 'de' }, kart.kelime));
    if (!acik) {
      parcalar.push(el('div', { class: 'ek' }, tur === 'hal' ? 'Akkusativ mi, Dativ mi, ikisi mi?' : 'Perfekt nasıl? Regelmäßig mi?'));
      return parcalar;
    }
    parcalar.push(el('hr'));
    if (tur === 'hal') {
      parcalar.push(
        el('div', { class: 'durum-adi ' + kart.durum, lang: 'de' }, DURUM[kart.durum]),
        el('div', { class: 'kalip', lang: 'de' }, kart.kalip));
    } else {
      parcalar.push(
        el('div', { class: 'perfekt', lang: 'de' }, kart.perfekt),
        el('div', { class: 'duzen ' + kart.perfektTur, lang: 'de' }, TUR[kart.perfektTur]),
        kart.not ? el('div', { class: 'ek' }, kart.not) : null);
    }
    parcalar.push(el('div', { class: 'anlam kucuk' }, kart.tr), el('div', { class: 'ornek', lang: 'de' }, kart.ornek));
    return parcalar.filter(Boolean);
  }

  function baslik(metin, sag) {
    return el('header', { class: 'ust' },
      el('button', { class: 'duz', onclick: anaSayfa }, '‹ Ana sayfa'),
      el('h2', null, metin),
      sag || el('span', { class: 'bosluk' }));
  }

  function kayitUyarisi() {
    return kayitHatasi ? el('p', { class: 'uyari' }, 'İlerleme kaydedilemiyor. Safari gizli modda olabilir veya telefonda yer kalmamış olabilir.') : null;
  }

  /* ---------- Ana sayfa ---------- */

  var sayfa = 'ana';

  function anaSayfa() {
    sayfa = 'ana';
    geriAlinacak = [];
    var liste = el('div', { class: 'desteler' });
    DESTELER.forEach(function (d) {
      var s = siradakiler(d.id);
      var g = gorulen(d.id);
      var toplam = kelimeler[d.id].length;
      var bitti = !s.tekrar.length && !s.yeni.length;
      var cubuk = el('div', { class: 'cubuk' }, el('i'));
      cubuk.firstChild.style.width = (toplam ? 100 * g / toplam : 0) + '%';
      liste.appendChild(el('section', { class: 'deste' },
        el('button', { class: 'deste-calis', onclick: function () { calis(d.id); } },
          el('span', { class: 'seviye' + (d.tur ? ' fiil' : '') }, d.ad),
          el('span', { class: 'bilgi' },
            el('strong', null, bitti ? 'Bugünlük tamam ✓' : s.tekrar.length + ' tekrar · ' + s.yeni.length + ' yeni'),
            el('small', null, d.alt + ' · ' + g + ' / ' + toplam + ' ' + birim(d.id) + ' görüldü'),
            cubuk)),
        el('button', { class: 'duz liste-ac', onclick: function () { listeSayfasi(d.id); } }, 'Liste')));
    });

    var iosSafari = window.navigator.standalone === false;

    goster(
      el('h1', null, 'Almanca Kartlar'),
      iosSafari ? el('p', { class: 'uyari' }, 'Önce Paylaş düğmesinden "Ana Ekrana Ekle" de. Sonra uygulamayı hep o simgeden aç; Safari\'deki ilerleme simgeye taşınmaz.') : null,
      kayitUyarisi(),
      liste,
      el('button', { class: 'ikincil', onclick: ayarSayfasi }, 'Ayarlar ve yedek'),
      el('p', { class: 'durum', id: 'durum' }, durumMetni));
  }

  /* ---------- Çalışma ---------- */

  var geriAlinacak = [];

  function calis(deste, acik) {
    sayfa = 'calis';
    var s = siradakiler(deste);
    var kart = s.tekrar[0] || s.yeni[0];
    if (!kart) return bittiSayfasi(deste);
    kartGoster(deste, kart, s, acik);
  }

  function kartGoster(desteId, kart, s, acik) {
    var geri = geriAlinacak.length
      ? el('button', { class: 'duz', onclick: function () { geriAl(desteId); } }, 'Geri al')
      : null;

    var govde = el('div', { class: 'kart' + (acik ? ' acik' : '') });
    kartIcerigi(deste(desteId).tur, kart, acik).forEach(function (p) { govde.appendChild(p); });
    if (!acik) govde.onclick = function () { kartGoster(desteId, kart, s, true); };

    var alt;
    if (acik) {
      var onceki = veri.kartlar[kart.id];
      alt = el('div', { class: 'alt uc' });
      [['zor', 'Zor'], ['orta', 'Orta'], ['kolay', 'Kolay']].forEach(function (c) {
        var gun = SRS.gunSayisi(onceki, c[0]);
        alt.appendChild(el('button', { class: c[0], onclick: function () { cevapVer(desteId, kart, c[0]); } },
          el('strong', null, c[1]), el('small', null, gun + ' gün')));
      });
    } else {
      alt = el('div', { class: 'alt' },
        el('button', { class: 'ana', onclick: function () { kartGoster(desteId, kart, s, true); } }, 'Cevabı göster'));
    }

    goster(
      baslik(desteAdi(desteId), geri),
      el('p', { class: 'sayac' }, s.tekrar.length + ' tekrar · ' + s.yeni.length + ' yeni' + (veri.kartlar[kart.id] ? '' : ' · bu ' + birim(desteId) + ' yeni')),
      kayitUyarisi(),
      govde,
      alt);
  }

  var sonDokunus = 0;

  function cevapVer(deste, kart, cevap) {
    // Çift dokunuş bir sonraki kartı da cevaplamasın
    var simdi = Date.now();
    if (simdi - sonDokunus < 250) return;
    sonDokunus = simdi;

    var gl = gunluk();
    var onceki = veri.kartlar[kart.id];
    geriAlinacak.push({ deste: deste, id: kart.id, onceki: onceki, gun: gl.gun });
    veri.kartlar[kart.id] = SRS.cevapla(onceki, cevap, bugun());
    if (!onceki) gl.yeni[deste] = (gl.yeni[deste] || 0) + 1;
    kaydet();
    calis(deste);
  }

  function geriAl(deste) {
    var son = geriAlinacak.pop();
    if (!son) return;
    if (son.onceki) {
      veri.kartlar[son.id] = son.onceki;
    } else {
      delete veri.kartlar[son.id];
      var gl = gunluk();
      if (gl.gun === son.gun && gl.yeni[son.deste]) gl.yeni[son.deste]--;
    }
    kaydet();
    var kart = kelimeler[son.deste].filter(function (k) { return k.id === son.id; })[0];
    sayfa = 'calis';
    kartGoster(deste, kart, siradakiler(deste), true);
  }

  function gunMetni(fark) {
    return fark <= 0 ? 'bugün' : fark === 1 ? 'yarın' : fark + ' gün sonra';
  }

  function bittiSayfasi(deste) {
    sayfa = 'bitti';
    var g = bugun();
    var enYakin = null;
    var adet = 0;
    kelimeler[deste].forEach(function (k) {
      var s = veri.kartlar[k.id];
      if (!s || s.d <= g) return;
      if (enYakin === null || s.d < enYakin) { enYakin = s.d; adet = 1; }
      else if (s.d === enYakin) adet++;
    });
    var kalanYeni = kelimeler[deste].length - gorulen(deste);
    var geri = geriAlinacak.length
      ? el('button', { class: 'duz', onclick: function () { geriAl(deste); } }, 'Geri al')
      : null;

    goster(
      baslik(desteAdi(deste), geri),
      el('div', { class: 'kart acik' },
        el('div', { class: 'kelime' }, 'Bugünlük bitti ✓'),
        el('div', { class: 'ornek' }, enYakin === null ? 'Bekleyen tekrar yok.' : 'Sıradaki tekrar ' + gunMetni(enYakin - g) + ': ' + adet + ' ' + birim(deste) + '.')),
      el('div', { class: 'alt' },
        kalanYeni > 0 ? el('button', {
          class: 'ana',
          onclick: function () {
            var gl = gunluk();
            var fazla = Math.max(0, (gl.yeni[deste] || 0) - veri.ayar.yeniSayisi - (gl.ek[deste] || 0));
            gl.ek[deste] = (gl.ek[deste] || 0) + fazla + 10;
            kaydet();
            calis(deste);
          }
        }, Math.min(10, kalanYeni) + ' yeni ' + birim(deste) + ' daha') : null));
  }

  /* ---------- Liste ---------- */

  function sadelestir(metin) {
    return metin.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
  }

  function listeSayfasi(desteId) {
    sayfa = 'liste';
    var g = bugun();
    var tur = deste(desteId).tur;
    var satirlar = kelimeler[desteId].slice().sort(function (a, b) {
      var x = a.kelime.replace(/^(der|die|das|sich) /, '');
      var y = b.kelime.replace(/^(der|die|das|sich) /, '');
      return x.localeCompare(y, 'de');
    }).map(function (k) {
      var s = veri.kartlar[k.id];
      var ayrinti = !tur ? k.ek : tur === 'hal' ? DURUM[k.durum] + ' · ' + k.kalip : k.perfekt + ' · ' + TUR[k.perfektTur] + (k.not ? ' · ' + k.not : '');
      var dugum = el('li', null,
        el('div', null,
          tur ? seviyeEtiketi(k.seviye) : null,
          el('b', { class: artikelSinifi(k.kelime).trim(), lang: 'de' }, k.kelime),
          !tur && k.ek ? el('small', { lang: 'de' }, ' ' + k.ek) : null),
        tur ? el('div', { class: 'ayrinti', lang: 'de' }, ayrinti) : null,
        el('div', null, k.tr),
        el('div', { class: 'ornek', lang: 'de' }, k.ornek),
        s ? el('div', { class: 'zaman' }, 'Tekrar: ' + gunMetni(s.d - g)) : null);
      return { dugum: dugum, ara: sadelestir(k.kelime + ' ' + k.tr + (tur ? ' ' + k.seviye + ' ' + ayrinti : '')) };
    });
    var ul = el('ul', { class: 'kelime-listesi' });
    satirlar.forEach(function (s) { ul.appendChild(s.dugum); });
    var arama = el('input', {
      type: 'search', placeholder: tur === 'hal' ? 'Fiil, anlam, b1, dativ…' : tur ? 'Fiil, anlam, b1, unregelmäßig…' : 'Almanca veya Türkçe ara', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off',
      oninput: function () {
        var a = sadelestir(arama.value.trim());
        satirlar.forEach(function (s) { s.dugum.hidden = a !== '' && s.ara.indexOf(a) === -1; });
      }
    });
    goster(baslik(desteAdi(desteId) + ' · ' + kelimeler[desteId].length + ' ' + birim(desteId)),
      tur === 'hal' ? el('p', { class: 'sayac' }, ACIKLAMA) : null, arama, ul);
  }

  /* ---------- Ayarlar ve yedek ---------- */

  function yedekMetni() {
    return JSON.stringify({ uygulama: 'almanca-kartlar', surum: 1, tarih: new Date().toISOString(), veri: veri });
  }

  function yedekAl(bildir) {
    var ad = 'almanca-kartlar-yedek-' + new Date().toISOString().slice(0, 10) + '.txt';
    var metin = yedekMetni();
    var dosya = null;
    try { dosya = new File([metin], ad, { type: 'text/plain' }); } catch (e) {}
    if (dosya && navigator.canShare && navigator.canShare({ files: [dosya] })) {
      navigator.share({ files: [dosya] }).then(
        function () { bildir('Yedek paylaşıldı.'); },
        function () { bildir('Yedek alınmadı.'); });
      return;
    }
    var a = el('a', { href: URL.createObjectURL(new Blob([metin], { type: 'text/plain' })), download: ad });
    document.body.appendChild(a);
    a.click();
    a.remove();
    bildir('Yedek dosyası indirildi.');
  }

  function yedekGecerliMi(y) {
    if (!y || y.uygulama !== 'almanca-kartlar' || !y.veri) return false;
    var v = y.veri;
    if (!v.kartlar || !v.gunluk || !v.gunluk.yeni || !v.gunluk.ek || !v.ayar) return false;
    return Object.keys(v.kartlar).every(function (id) {
      var k = v.kartlar[id];
      return k && typeof k.d === 'number' && typeof k.s === 'number' && typeof k.n === 'number';
    });
  }

  function geriYukle(metin, bildir) {
    var y = null;
    try { y = JSON.parse(metin); } catch (e) {}
    if (!yedekGecerliMi(y)) return bildir('Bu dosya bir Almanca Kartlar yedeği değil.');
    var adet = Object.keys(y.veri.kartlar).length;
    if (!window.confirm('Şimdiki ilerlemenin yerine bu yedek (' + adet + ' kelime) yüklensin mi?')) return;
    veri = y.veri;
    kaydet();
    bildir('Yedek yüklendi.');
  }

  function ayarSayfasi() {
    sayfa = 'ayar';
    var mesaj = el('p', { class: 'durum', role: 'status' });
    function bildir(m) { mesaj.textContent = m; }

    var secim = el('select', {
      onchange: function () { veri.ayar.yeniSayisi = Number(secim.value); kaydet(); bildir('Kaydedildi.'); }
    });
    [5, 10, 20, 30, 50].forEach(function (n) {
      var o = el('option', { value: n }, n + ' kelime');
      if (n === veri.ayar.yeniSayisi) o.selected = true;
      secim.appendChild(o);
    });

    var dosyaSec = el('input', {
      type: 'file', accept: '.txt,.json,text/plain', id: 'dosya',
      onchange: function () {
        var f = dosyaSec.files[0];
        if (!f) return;
        var r = new FileReader();
        r.onload = function () { geriYukle(r.result, bildir); dosyaSec.value = ''; };
        r.readAsText(f);
      }
    });

    goster(
      baslik('Ayarlar'),
      el('section', { class: 'kutu' },
        el('h3', null, 'Günde kaç yeni kart? (her sekme için)'),
        secim),
      el('section', { class: 'kutu' },
        el('h3', null, 'Yedek'),
        el('p', null, 'İlerleme yalnızca bu telefonda durur. Ara sıra yedek alıp Dosyalar\'a kaydet.'),
        el('button', { class: 'ana', onclick: function () { yedekAl(bildir); } }, 'Yedek al'),
        el('label', { for: 'dosya' }, 'Yedekten geri yükle:'),
        dosyaSec),
      el('section', { class: 'kutu' },
        el('h3', null, 'Akk / Dat sekmesi'),
        el('p', null, ACIKLAMA)),
      el('section', { class: 'kutu' },
        el('h3', null, 'Tekrar kuralı'),
        el('p', null, 'Zor: 1 gün sonra. Orta: 2 gün sonra. Kolay: 4 gün sonra; aynı kartta art arda Kolay dersen 8, 16, 32... gün. Zor veya Orta dersen Kolay yine 4 günden başlar.')),
      mesaj);
  }

  /* ---------- Çevrimdışı ---------- */

  var durumMetni = 'İnternetsiz kullanım hazırlanıyor… (internet açık kalsın)';

  function durumYaz(m) {
    durumMetni = m;
    var d = document.getElementById('durum');
    if (d) d.textContent = m;
  }

  function cevrimdisiHazirla() {
    if (!('serviceWorker' in navigator) || !window.caches) {
      durumYaz('Bu açılışta internetsiz kayıt yapılamıyor. Uygulamayı https adresinden aç.');
      return;
    }
    navigator.serviceWorker.register('sw.js').catch(function () {
      durumYaz('İnternetsiz kayıt yapılamadı. İnternet açıkken tekrar aç.');
    });
    navigator.serviceWorker.ready.then(function () {
      return Promise.all(['a1.js', 'a2.js', 'b1.js', 'b2.js', 'fiiller.js', 'app.js'].map(function (f) { return caches.match(f); }));
    }).then(function (sonuc) {
      if (sonuc.every(Boolean)) durumYaz('✓ İnternetsiz kullanıma hazır');
    });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  }

  // Ertesi gün uygulamaya dönülünce sayılar yenilensin
  var acikGun = bugun();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || bugun() === acikGun) return;
    acikGun = bugun();
    if (sayfa === 'ana' || sayfa === 'bitti') anaSayfa();
  });

  anaSayfa();
  cevrimdisiHazirla();
})();
