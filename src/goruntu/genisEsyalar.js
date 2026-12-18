// Geniş model (assets/model/esya.tflite): Google'ın hazır MobileNet v1 ImageNet modeli (1000 sınıf, ücretsiz, açık lisans).
// Kaynak: storage.googleapis.com/download.tensorflow.org/models/tflite/mobilenet_v1_1.0_224_quant_and_labels.zip
// Sınıfların çoğu hayvan, bina, yiyecek; burada yalnızca kampüste kaybolabilecek TAŞINABİLİR eşyalar Türkçeye bağlandı.
// Anahtar: modelin çıkış numarası (labels_mobilenet_quant_v1_224.txt satır sırası, 0 = arka plan). Listede olmayanlar öneri üretmez.
// Akıllı telefonlar modelde "cellular telephone", "iPod" ve "hand-held computer" arasında bölünür; üçü de "telefon" sayılır.
// Kulaklık ve anahtar bu modelde yok: onlar için formda "tanıyamadı" uyarısı çıkar, kullanıcı kendisi yazar.
export const GENIS_ESYALAR = {
  403: { ad: 'gitar', kategori: 'Diğer' }, // acoustic guitar
  412: { ad: 'önlük', kategori: 'Giyim' }, // apron
  415: { ad: 'sırt çantası', kategori: 'Çanta' }, // backpack
  419: { ad: 'tükenmez kalem', kategori: 'Diğer' }, // ballpoint
  431: { ad: 'basketbol topu', kategori: 'Diğer' }, // basketball
  435: { ad: 'havlu', kategori: 'Diğer' }, // bath towel
  447: { ad: 'klasör', kategori: 'Kitap / Defter' }, // binder
  448: { ad: 'dürbün', kategori: 'Diğer' }, // binoculars
  453: { ad: 'şapka', kategori: 'Giyim' }, // bonnet
  458: { ad: 'papyon', kategori: 'Giyim' }, // bow tie
  465: { ad: 'kemer', kategori: 'Giyim' }, // buckle
  475: { ad: 'hırka', kategori: 'Giyim' }, // cardigan
  488: { ad: 'telefon', kategori: 'Elektronik' }, // cellular telephone
  489: { ad: 'zincir', kategori: 'Diğer' }, // chain
  503: { ad: 'terlik', kategori: 'Giyim' }, // clog
  505: { ad: 'kupa', kategori: 'Diğer' }, // coffee mug
  508: { ad: 'şifreli kilit', kategori: 'Diğer' }, // combination lock
  509: { ad: 'klavye', kategori: 'Elektronik' }, // computer keyboard
  515: { ad: 'bot', kategori: 'Giyim' }, // cowboy boot
  516: { ad: 'şapka', kategori: 'Giyim' }, // cowboy hat
  519: { ad: 'kask', kategori: 'Diğer' }, // crash helmet
  524: { ad: 'koltuk değneği', kategori: 'Diğer' }, // crutch
  532: { ad: 'saat', kategori: 'Elektronik' }, // digital watch
  543: { ad: 'baget', kategori: 'Diğer' }, // drumstick
  547: { ad: 'gitar', kategori: 'Diğer' }, // electric guitar
  550: { ad: 'zarf', kategori: 'Kitap / Defter' }, // envelope
  559: { ad: 'flüt', kategori: 'Diğer' }, // flute
  561: { ad: 'kask', kategori: 'Diğer' }, // football helmet
  564: { ad: 'dolma kalem', kategori: 'Diğer' }, // fountain pen
  569: { ad: 'mont', kategori: 'Giyim' }, // fur coat
  585: { ad: 'toka', kategori: 'Diğer' }, // hair slide
  591: { ad: 'telefon', kategori: 'Elektronik' }, // hand-held computer
  592: { ad: 'mendil', kategori: 'Diğer' }, // handkerchief
  593: { ad: 'harici disk', kategori: 'Elektronik' }, // hard disc
  594: { ad: 'mızıka', kategori: 'Diğer' }, // harmonica
  606: { ad: 'telefon', kategori: 'Elektronik' }, // iPod
  609: { ad: 'pantolon', kategori: 'Giyim' }, // jean
  611: { ad: 'forma', kategori: 'Giyim' }, // jersey
  614: { ad: 'oyun kolu', kategori: 'Elektronik' }, // joystick
  616: { ad: 'dizlik', kategori: 'Giyim' }, // knee pad
  618: { ad: 'önlük', kategori: 'Giyim' }, // lab coat
  528: { ad: 'bilgisayar', kategori: 'Elektronik' }, // desktop computer
  621: { ad: 'bilgisayar', kategori: 'Elektronik' }, // laptop
  623: { ad: 'lens kapağı', kategori: 'Elektronik' }, // lens cap
  627: { ad: 'çakmak', kategori: 'Diğer' }, // lighter
  630: { ad: 'ruj', kategori: 'Diğer' }, // lipstick
  631: { ad: 'ayakkabı', kategori: 'Giyim' }, // Loafer
  632: { ad: 'krem', kategori: 'Diğer' }, // lotion
  633: { ad: 'hoparlör', kategori: 'Elektronik' }, // loudspeaker
  636: { ad: 'pusula', kategori: 'Diğer' }, // magnetic compass
  637: { ad: 'çanta', kategori: 'Çanta' }, // mailbag
  644: { ad: 'maske', kategori: 'Diğer' }, // mask
  651: { ad: 'mikrofon', kategori: 'Elektronik' }, // microphone
  656: { ad: 'etek', kategori: 'Giyim' }, // miniskirt
  659: { ad: 'eldiven', kategori: 'Giyim' }, // mitten
  668: { ad: 'kep', kategori: 'Giyim' }, // mortarboard
  671: { ad: 'scooter', kategori: 'Diğer' }, // motor scooter
  672: { ad: 'bisiklet', kategori: 'Diğer' }, // mountain bike
  674: { ad: 'mouse', kategori: 'Elektronik' }, // mouse
  680: { ad: 'kolye', kategori: 'Diğer' }, // necklace
  665: { ad: 'bilgisayar', kategori: 'Elektronik' }, // monitor
  682: { ad: 'bilgisayar', kategori: 'Elektronik' }, // notebook
  696: { ad: 'kilit', kategori: 'Diğer' }, // padlock
  710: { ad: 'kalem kutusu', kategori: 'Diğer' }, // pencil box
  711: { ad: 'kalemtıraş', kategori: 'Diğer' }, // pencil sharpener
  712: { ad: 'parfüm', kategori: 'Diğer' }, // perfume
  721: { ad: 'ilaç kutusu', kategori: 'Diğer' }, // pill bottle
  722: { ad: 'yastık', kategori: 'Diğer' }, // pillow
  723: { ad: 'pinpon topu', kategori: 'Diğer' }, // ping-pong ball
  729: { ad: 'poşet', kategori: 'Çanta' }, // plastic bag
  733: { ad: 'fotoğraf makinesi', kategori: 'Elektronik' }, // Polaroid camera
  736: { ad: 'yağmurluk', kategori: 'Giyim' }, // poncho
  738: { ad: 'şişe', kategori: 'Diğer' }, // pop bottle
  749: { ad: 'çanta', kategori: 'Çanta' }, // purse
  753: { ad: 'raket', kategori: 'Diğer' }, // racket
  755: { ad: 'radyo', kategori: 'Elektronik' }, // radio
  760: { ad: 'fotoğraf makinesi', kategori: 'Elektronik' }, // reflex camera
  762: { ad: 'kumanda', kategori: 'Elektronik' }, // remote control
  768: { ad: 'silgi', kategori: 'Diğer' }, // rubber eraser
  770: { ad: 'cetvel', kategori: 'Diğer' }, // rule
  771: { ad: 'spor ayakkabı', kategori: 'Giyim' }, // running shoe
  775: { ad: 'sandalet', kategori: 'Giyim' }, // sandal
  797: { ad: 'bere', kategori: 'Giyim' }, // ski mask
  798: { ad: 'uyku tulumu', kategori: 'Diğer' }, // sleeping bag
  806: { ad: 'futbol topu', kategori: 'Diğer' }, // soccer ball
  807: { ad: 'çorap', kategori: 'Giyim' }, // sock
  809: { ad: 'şapka', kategori: 'Giyim' }, // sombrero
  824: { ad: 'stetoskop', kategori: 'Diğer' }, // stethoscope
  825: { ad: 'şal', kategori: 'Giyim' }, // stole
  827: { ad: 'saat', kategori: 'Elektronik' }, // stopwatch
  835: { ad: 'ceket', kategori: 'Giyim' }, // suit
  837: { ad: 'güneş gözlüğü', kategori: 'Diğer' }, // sunglass
  838: { ad: 'güneş gözlüğü', kategori: 'Diğer' }, // sunglasses
  839: { ad: 'güneş kremi', kategori: 'Diğer' }, // sunscreen
  842: { ad: 'sweatshirt', kategori: 'Giyim' }, // sweatshirt
  851: { ad: 'oyuncak ayı', kategori: 'Diğer' }, // teddy
  853: { ad: 'tenis topu', kategori: 'Diğer' }, // tennis ball
  870: { ad: 'trençkot', kategori: 'Giyim' }, // trench coat
  873: { ad: 'tripod', kategori: 'Diğer' }, // tripod
  880: { ad: 'şemsiye', kategori: 'Diğer' }, // umbrella
  890: { ad: 'keman', kategori: 'Diğer' }, // violin
  891: { ad: 'voleybol topu', kategori: 'Diğer' }, // volleyball
  894: { ad: 'cüzdan', kategori: 'Cüzdan / Para' }, // wallet
  899: { ad: 'matara', kategori: 'Diğer' }, // water bottle
  903: { ad: 'düdük', kategori: 'Diğer' }, // whistle
  907: { ad: 'kravat', kategori: 'Giyim' }, // Windsor tie
  918: { ad: 'dergi', kategori: 'Kitap / Defter' }, // comic book
  922: { ad: 'kitap', kategori: 'Kitap / Defter' }, // book jacket
  969: { ad: 'bardak', kategori: 'Diğer' }, // cup
  783: { ad: 'bilgisayar', kategori: 'Elektronik' }, // screen
};
