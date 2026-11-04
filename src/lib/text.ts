export const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export const parseItem = (s: string) => {
  const k = s.indexOf(" ");
  return { e: s.slice(0, k), n: s.slice(k + 1) };
};

export const fq = (n: number) => String(+(+n).toFixed(2)).replace(".", ",");

const STEPS: Record<string, number> = { g: 50, ml: 50, cl: 10, kg: 0.5, L: 0.5 };
export const step = (u: string) => STEPS[u] || 1;

export const newId = () => "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export const searchKey = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[’‘ʼ'\-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
