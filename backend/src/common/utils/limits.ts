/**
 * Batas wajar nilai uang per lead / per invoice: Rp 10 miliar.
 * NexCRM ditujukan untuk tim penjualan UMKM. Tanpa batas, satu angka salah ketik
 * (misalnya kelebihan beberapa nol) membuat dashboard dan grafik tidak terbaca.
 */
export const MAX_AMOUNT = 10_000_000_000;
export const MAX_AMOUNT_MESSAGE = 'Nilai maksimal Rp 10 miliar';
