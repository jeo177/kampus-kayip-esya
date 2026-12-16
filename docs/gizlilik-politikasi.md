# EşleBul Gizlilik Politikası

Son güncelleme: 16 Aralık 2026

EşleBul, Muş Alparslan Üniversitesi yerleşkesinde kaybedilen ve bulunan eşyaları eşleştiren, ücretsiz bir öğrenci projesidir (geliştiren: Jihat Oruç). Uygulama üniversitenin resmî uygulaması değildir. Bu sayfa hangi verilerin işlendiğini ve bunları nasıl silebileceğini anlatır.

## Toplanmayan veriler

Ad, e-posta, telefon numarası, şifre, GPS konumu ve rehber istenmez. Uygulamada reklam ve reklam takibi yoktur.

## İşlenen veriler

| Veri | Neden? | Kim görür? |
| --- | --- | --- |
| Rastgele kullanıcı numarası | Her telefon sunucuya anonim bir kullanıcı olarak bağlanır; ilanların ve mesajların sana ait olduğu böyle bilinir | Ekranda gösterilmez; ilanlarla birlikte diğer telefonlara teknik bilgi olarak iletilir |
| İlan bilgileri: tür, açıklama, kategori, seçtiğin bina, zaman aralığı | Kayıp ve bulunan ilanları eşleştirmek | Uygulamayı kullanan herkes |
| İlana eklediğin fotoğraf | Eşyanın sahibinin onu tanıması | Uygulamayı kullanan herkes; fotoğrafın internet adresini bilen herkes açabilir |
| Uygulama içi mesajlar | Teslimi konuşmak | Eşleşmenin iki tarafı |
| Şikâyetler: neden, ilgili ilan ve karşı tarafın son mesajları | Kurallara aykırı içeriği incelemek | Geliştirici |
| Engellediğin kişiler | Engeli uygulamak | Yalnızca sen |
| Kampüs üyeliği | Kampüs kodunu girdiğinde rastgele kullanıcı numaran "üye" olarak kaydedilir; böylece uygulama yalnızca kampüs topluluğuna hizmet eder. Girdiğin kod saklanmaz, yalnızca yanlış deneme sayısı tutulur | Geliştirici |
| Bildirim jetonu | Telefonuna yeni mesaj ve eşleşme bildirimi göndermek. Yalnızca bildirim iznini verirsen kaydedilir. Jeton ad ya da kimlik taşımaz | Yalnızca sunucu; bildirimi iletmek için Expo ve Google (Firebase Cloud Messaging) bu jetonu işler |

Kameraya ve fotoğraflara yalnızca sen ilana fotoğraf eklerken erişilir. Fotoğraftaki eşyayı tanıyıp açıklama önermek telefonunda yapılır; fotoğraf bu amaçla hiçbir yere gönderilmez. Bildirim izni isteğe bağlıdır; vermezsen uygulama çalışmaya devam eder. Bildirimle mesajın metni taşınmaz, yalnızca "yeni mesaj var" bilgisi gider. Eşleştirme telefonunda yapılır. Sunucu hizmeti sağlayıcısı, çalışması gereği IP adresi gibi teknik bağlantı kayıtları tutabilir.

Uygulamayı geliştiren kişi, sunucunun yöneticisi olarak bu verilere teknik olarak erişebilir. Bu erişim yalnızca şikâyetleri incelemek ve teknik sorunları çözmek için kullanılır.

## Nerede saklanır, kiminle paylaşılır?

Veriler telefonunda ve Supabase altyapısında, Avrupa Birliği'ndeki (İrlanda) bir sunucuda tutulur. Telefon ile sunucu arasındaki bağlantı şifrelidir (HTTPS). Bildirimler Expo (push servisi) ve Google (Firebase Cloud Messaging) üzerinden iletilir; bu hizmetler yalnızca bildirim jetonunu görür, ilan ya da mesaj içeriğini görmez. Veriler satılmaz ve reklam amacıyla paylaşılmaz. Yasal bir zorunluluk olursa yetkili makamlara verilebilir.

## Ne kadar saklanır, nasıl silinir?

- **Tek bir ilan:** İlanlarım ekranında çöp kutusuna dokun. İlan ve fotoğrafı sunucudan da silinir.
- **Her şey:** Profil → "Hesabımı ve verilerimi sil". Anonim hesabın, kampüs üyeliğin, bildirim jetonun, ilanların, fotoğrafların, mesajların ve engel listen telefondan ve sunucudan silinir. Bu işlem internet bağlantısı ister.
- Sen silmediğin sürece veriler proje sürdüğü müddetçe saklanır.
- Gönderilmiş şikâyetler, incelenebilmesi için hesap silindikten sonra da kalır; şikâyet edenin kullanıcı numarası kayıttan çıkarılır.
- Karşı tarafın telefonuna daha önce inmiş mesajlar onun telefonunda kalabilir.
- Uygulamayı yalnızca telefondan kaldırmak sunucudaki verileri silmez. Önce hesabını sil.

## Çocuklar

Uygulama üniversite öğrencileri ve çalışanları içindir, çocuklara yönelik değildir.

## Değişiklikler ve iletişim

Politika değişirse bu sayfa ve üstteki tarih güncellenir. Soru, silme talebi ve şikâyetler için: [jihatoruc085@gmail.com](mailto:jihatoruc085@gmail.com)

Ayrıca bkz. [Kullanım koşulları](kullanim-kosullari.md)
