// Tekrar kuralları: Zor 1 gün, Orta 2 gün, Kolay 4 gün.
// Kolay art arda seçildikçe ikiye katlanır (4, 8, 16, 32...). Zor veya Orta seçilirse Kolay yine 4 günden başlar.
(function (kok) {
  'use strict';

  function kolayGun(seri) {
    return 4 * Math.pow(2, seri || 0);
  }

  function gunSayisi(kart, cevap) {
    if (cevap === 'zor') return 1;
    if (cevap === 'orta') return 2;
    if (cevap === 'kolay') return kolayGun(kart ? kart.s : 0);
    throw new Error('Bilinmeyen cevap: ' + cevap);
  }

  // kart: { d: tekrar günü, s: art arda Kolay sayısı, n: toplam cevap } veya yeni kelimede undefined
  function cevapla(kart, cevap, bugunNo) {
    return {
      d: bugunNo + gunSayisi(kart, cevap),
      s: cevap === 'kolay' ? (kart ? kart.s : 0) + 1 : 0,
      n: (kart ? kart.n : 0) + 1
    };
  }

  // Telefonun yerel tarihine göre gün numarası (yaz/kış saati etkilemez)
  function gunNo(tarih) {
    return Math.floor(Date.UTC(tarih.getFullYear(), tarih.getMonth(), tarih.getDate()) / 86400000);
  }

  var SRS = { kolayGun: kolayGun, gunSayisi: gunSayisi, cevapla: cevapla, gunNo: gunNo };
  if (typeof module !== 'undefined' && module.exports) module.exports = SRS;
  else kok.SRS = SRS;
})(this);
