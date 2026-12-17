// პირველი ეკრანის ცოცხალი ფონი: საქართველოს ნამდვილი ფოტოები ნელი მოძრაობითა და რბილი გადასვლით (Wikimedia Commons).
(function () {
  function commons(path, file) {
    return 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + path + '/' + file + '/1920px-' + file;
  }
  var photos = [
    { src: commons('4/4c', 'Gergeti_Trinity_Church_09.23.jpg'), place: 'გერგეტის სამება, ყაზბეგი', credit: 'Supanut Arunoprayote / CC BY 4.0' },
    { src: commons('f/f9', 'Ushguli_Svaneti_Georgia.JPG'), place: 'უშგული, სვანეთი', credit: 'Florian Pinel / CC BY-SA 3.0' },
    { src: commons('d/db', 'Old_Town_and_Narikala%2C_Tbilisi.jpg'), place: 'ძველი თბილისი და ნარიყალა', credit: 'Saskia Heijltjes / CC BY-SA 2.0' },
    { src: commons('2/20', '2025-05-25_Vardzia_9.jpg'), place: 'ვარძია, სამცხე-ჯავახეთი', credit: 'Alexkom000 / CC BY 4.0' },
    { src: commons('b/bc', 'Alaverdi_Monastery%2C_Kakheti%2C_Georgia.jpg'), place: 'ალავერდის მონასტერი, კახეთი', credit: 'Max Benidze / CC BY-SA 2.0' },
    { src: commons('4/41', 'Khikhani_Fortress%2C_Ajaria%2C_Georgia.jpg'), place: 'ხიხანის ციხე, აჭარა', credit: 'Boris Kuznetsov / CC BY 2.0' }
  ];

  var root = document.getElementById('heroBg');
  var credit = document.getElementById('heroCredit');
  if (!root) return;

  var style = document.createElement('style');
  style.textContent =
    '#heroBg .shot{position:absolute;inset:0;background:center/cover no-repeat;opacity:0;transition:opacity 2s ease}' +
    '#heroBg .shot.on{opacity:1}' +
    '#heroBg .shot.move{animation:liveDrift 14s ease-out both}' +
    '@keyframes liveDrift{from{transform:scale(1.02)}to{transform:scale(1.16) translate(-1.5%,-1%)}}' +
    // იგივე დაბინდვა და ლურჯი ნათება, რაც საიტის სხვა მთავარ ეკრანებზე
    '#heroBg .veil{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(22,119,255,.18) 0%,transparent 55%),linear-gradient(to bottom,rgba(2,6,23,.7),rgba(2,6,23,.4),rgba(2,6,23,.8))}' +
    '@media (prefers-reduced-motion:reduce){#heroBg .shot{transition:none}#heroBg .shot.move{animation:none}}';
  document.head.appendChild(style);

  root.innerHTML = '<div class="shot"></div><div class="shot"></div><div class="veil"></div>';

  var layers = root.querySelectorAll('.shot');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var index = 0, front = 0;

  function show() {
    var photo = photos[index];
    index = (index + 1) % photos.length;
    var img = new Image();
    // ახალი ფოტო მხოლოდ სრულად ჩატვირთვის შემდეგ ჩნდება
    img.onload = function () {
      var next = layers[1 - front];
      next.classList.remove('move');
      next.style.backgroundImage = 'url("' + photo.src + '")';
      void next.offsetWidth; // ანიმაცია თავიდან იწყება
      next.classList.add('move', 'on');
      layers[front].classList.remove('on');
      front = 1 - front;
      credit.textContent = photo.place + ' • ' + photo.credit;
      if (!still.matches) setTimeout(show, 9000);
    };
    img.onerror = function () { setTimeout(show, 3000); };
    img.src = photo.src;
  }
  show();
})();
