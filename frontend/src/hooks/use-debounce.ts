import { useEffect, useState } from 'react';

/**
 * Menunda perubahan nilai. Dipakai di kolom pencarian agar API
 * tidak dipanggil di setiap ketikan, tetapi setelah user berhenti mengetik.
 */
export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
