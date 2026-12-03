const PRODUCTS = [
  {
    id: "denim", category: "하의", brand: "데일리핏 스탠다드", name: "와이드 데님 팬츠",
    price: 49900, discount: 20, rating: 4.6, reviews: 128, shape: "pants", color: "#4A6A9A",
    sizes: [{ size: "S", stock: "있음" }, { size: "M", stock: "있음" }, { size: "L", stock: "품절 임박" }],
    measure: { cols: ["허리", "허벅지", "밑위", "총장"], rows: { S: [72, 31, 28, 100], M: [76, 32.5, 29, 101], L: [80, 34, 30, 102] } },
    model: { height: 168, weight: 54, size: "M" },
    sizeReview: { count: 128, small: 62, fit: 31, large: 7,
      similar: [
        { body: "165cm · 55kg", bought: "M", text: "허리가 살짝 작아요. 평소 M인데 L도 괜찮았을 듯해요." },
        { body: "168cm · 53kg", bought: "M", text: "길이는 딱 좋고 허리는 조금 타이트해요." },
        { body: "162cm · 52kg", bought: "L", text: "한 치수 크게 샀더니 편하게 맞아요." }
      ] },
    exchangeFree: true
  },
  {
    id: "tee", category: "상의", brand: "데일리핏 스탠다드", name: "베이직 반팔 티셔츠",
    price: 19900, discount: 10, rating: 4.7, reviews: 312, shape: "tee", color: "#F4F1EA",
    sizes: [{ size: "S", stock: "있음" }, { size: "M", stock: "있음" }, { size: "L", stock: "있음" }],
    measure: { cols: ["어깨", "가슴", "총장"], rows: { S: [44, 50, 66], M: [46, 53, 68], L: [48, 56, 70] } },
    model: null,
    sizeReview: { count: 96, small: 12, fit: 80, large: 8, similar: [] },
    exchangeFree: true
  },
  {
    id: "shirt", category: "상의", brand: "데일리핏", name: "오버핏 린넨 셔츠",
    price: 39900, discount: 15, rating: 4.5, reviews: 64, shape: "shirt", color: "#D9E2EC",
    sizes: [{ size: "M", stock: "있음" }, { size: "L", stock: "있음" }],
    measure: null, model: { height: 172, weight: 56, size: "M" },
    sizeReview: { count: 14, small: 20, fit: 70, large: 10, similar: [] },
    exchangeFree: true
  },
  {
    id: "cardigan", category: "아우터", brand: "데일리핏", name: "울 블렌드 니트 가디건",
    price: 59900, discount: 25, rating: 4.8, reviews: 87, shape: "cardigan", color: "#B9A48A",
    sizes: [{ size: "FREE", stock: "있음" }],
    measure: { cols: ["어깨", "가슴", "총장"], rows: { FREE: [50, 58, 64] } }, model: { height: 166, weight: 50, size: "FREE" },
    sizeReview: { count: 87, small: 5, fit: 85, large: 10, similar: [] },
    exchangeFree: false
  },
  {
    id: "skirt", category: "하의", brand: "데일리핏", name: "코튼 롱 스커트",
    price: 34900, discount: 0, rating: 4.4, reviews: 41, shape: "skirt", color: "#2F3A2F",
    sizes: [{ size: "S", stock: "있음" }, { size: "M", stock: "품절" }],
    measure: null, model: null,
    sizeReview: { count: 41, small: 30, fit: 60, large: 10, similar: [] },
    exchangeFree: true
  },
  {
    id: "bag", category: "가방", brand: "데일리핏 데일리", name: "캔버스 숄더백",
    price: 29900, discount: 30, rating: 4.6, reviews: 205, shape: "bag", color: "#E3D7C1",
    sizes: [{ size: "ONE SIZE", stock: "있음" }],
    measure: null, model: null, sizeReview: null,
    exchangeFree: false
  }
];
