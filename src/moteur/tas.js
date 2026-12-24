// File de priorité : sort toujours la plus petite valeur en premier
export class Tas {
  constructor() {
    this.p = [];
    this.v = [];
  }
  get n() {
    return this.p.length;
  }
  push(p, v) {
    const A = this.p;
    const B = this.v;
    let i = A.length;
    A.push(p);
    B.push(v);
    while (i) {
      const j = (i - 1) >> 1;
      if (A[j] <= p) {
        break;
      }
      A[i] = A[j];
      B[i] = B[j];
      i = j;
    }
    A[i] = p;
    B[i] = v;
  }
  pop() {
    const A = this.p;
    const B = this.v;
    const r = B[0];
    const p = A.pop();
    const v = B.pop();
    const n = A.length;
    if (n) {
      let i = 0;
      for (;;) {
        let j = 2 * i + 1;
        if (j >= n) {
          break;
        }
        if (j + 1 < n && A[j + 1] < A[j]) {
          j++;
        }
        if (A[j] >= p) {
          break;
        }
        A[i] = A[j];
        B[i] = B[j];
        i = j;
      }
      A[i] = p;
      B[i] = v;
    }
    return r;
  }
}
