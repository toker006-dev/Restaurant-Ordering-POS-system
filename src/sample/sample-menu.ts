import type { LocalName } from "../application/values";

type SampleDish = LocalName & { priceKip: number };
type SampleCategory = LocalName & { dishes: SampleDish[] };

export const SAMPLE_RESTAURANT_SLUG = "sample";

/** For trying the project out. Anyone can read it, so never use it for real staff. */
export const SAMPLE_PASSWORD = "sample-password";

export const sampleRestaurant = { nameLo: "ຮ້ານອາຫານແຄມຂອງ", nameEn: "Mekong Side Kitchen" };

export const sampleMenu: SampleCategory[] = [
  {
    nameLo: "ອາຫານຈານຫຼັກ",
    nameEn: "Main dishes",
    dishes: [
      { nameLo: "ລາບໄກ່", nameEn: "Chicken laap", priceKip: 45_000 },
      { nameLo: "ເຂົ້າປຽກເສັ້ນ", nameEn: "Lao noodle soup", priceKip: 30_000 },
      { nameLo: "ເຂົ້າຜັດໝູ", nameEn: "Pork fried rice", priceKip: 35_000 },
      { nameLo: "ປີ້ງໄກ່", nameEn: "Grilled chicken", priceKip: 50_000 },
      { nameLo: "ເອາະຫຼາມ", nameEn: null, priceKip: 45_000 },
    ],
  },
  {
    nameLo: "ຕຳ",
    nameEn: "Pounded salads",
    dishes: [
      { nameLo: "ຕຳໝາກຫຸ່ງ", nameEn: "Papaya salad", priceKip: 25_000 },
      { nameLo: "ຕຳໝາກແຕງ", nameEn: "Cucumber salad", priceKip: 20_000 },
    ],
  },
  {
    nameLo: "ເຄື່ອງຄຽງ",
    nameEn: "Sides",
    dishes: [
      { nameLo: "ເຂົ້າໜຽວ", nameEn: "Sticky rice", priceKip: 10_000 },
      { nameLo: "ໄຂ່ດາວ", nameEn: "Fried egg", priceKip: 8_000 },
    ],
  },
  {
    nameLo: "ເຄື່ອງດື່ມ",
    nameEn: "Drinks",
    dishes: [
      { nameLo: "ນ້ຳດື່ມ", nameEn: "Drinking water", priceKip: 5_000 },
      { nameLo: "ກາເຟເຢັນ", nameEn: "Iced coffee", priceKip: 20_000 },
      { nameLo: "ນ້ຳໝາກພ້າວ", nameEn: "Coconut water", priceKip: 15_000 },
    ],
  },
];
