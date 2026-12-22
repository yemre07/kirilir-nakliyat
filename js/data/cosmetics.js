// Kozmetikler oynanışı değiştirmez. Görselleri Player.js üretir.
export const COSMETICS = {
  hat: { title: 'Şapka', items: [
    { id: 'kasket', name: 'Kurye Kasketi', price: 0 }, { id: 'fes', name: 'Tarihî Fes', price: 6000 }, { id: 'baret', name: 'Baret', price: 9000 },
    { id: 'asci', name: 'Aşçı Şapkası', price: 14000 }, { id: 'silindir', name: 'Beyefendi Silindiri', price: 24000 }, { id: 'tac', name: 'Kırmayan Kral Tacı', price: 60000 } ] },
  stache: { title: 'Bıyık', items: [
    { id: 'pala', name: 'Pala Bıyık', price: 0 }, { id: 'burma', name: 'Burma Bıyık', price: 5000 }, { id: 'firca', name: 'Diş Fırçası Değil', price: 7000 }, { id: 'beyaz', name: 'Emekli Usta', price: 12000 }, { id: 'altin', name: 'Altın Kaplama', price: 45000 } ] },
  glasses: { title: 'Gözlük', items: [
    { id: 'yok', name: 'Çıplak Göz', price: 0 }, { id: 'yuvarlak', name: 'Muhasebeci', price: 6000 }, { id: 'gunes', name: 'Güneş Gözlüğü', price: 11000 }, { id: 'kalp', name: 'Âşık Kurye', price: 18000 } ] },
  outfit: { title: 'Kıyafet', items: [
    { id: 'sari', name: 'Fragile Sarısı', price: 0, shirt: '#ffb703', vest: '#e4572e', pants: '#26355d' }, { id: 'takim', name: 'Garson Smokini', price: 12000, shirt: '#f8f9fa', vest: '#17171f', pants: '#17171f' },
    { id: 'trafik', name: 'Fosforlu Yelek', price: 9000, shirt: '#34495e', vest: '#c8ff1f', pants: '#34495e' }, { id: 'tatil', name: 'Tatil Modu', price: 15000, shirt: '#ff6f91', vest: '#17c3b2', pants: '#f4e3b2' }, { id: 'altin', name: 'Prestij Zırhı', price: 70000, shirt: '#f0b53a', vest: '#14213d', pants: '#14213d', metal: true } ] },
  shoes: { title: 'Ayakkabı', items: [
    { id: 'bot', name: 'İş Botu', price: 0, color: '#6b3a1e' }, { id: 'kirmizi', name: 'Kırmızı Spor', price: 5000, color: '#e63946' }, { id: 'ordek', name: 'Ördek Terlik', price: 13000, color: '#ffd23f' }, { id: 'palyaco', name: 'Palyaço Pabucu', price: 20000, color: '#e6399b' } ] },
};
export const DEFAULT_LOOK = { hat: 'kasket', stache: 'pala', glasses: 'yok', outfit: 'sari', shoes: 'bot' };
