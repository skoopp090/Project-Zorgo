export type MenuItem = {
  id: string;
  name: string;
  price: number;
};

export type Restaurant = {
  id: string;
  name: string;
  items: MenuItem[];
};

export const restaurants: Restaurant[] = [
  {
    id: "chipotle",
    name: "Chipotle Mexican Grill",
    items: [
      { id: "burrito",    name: "Burrito",      price: 9.50 },
      { id: "bowl",       name: "Burrito Bowl",  price: 9.50 },
      { id: "tacos",      name: "Tacos (3)",     price: 9.25 },
      { id: "chips-guac", name: "Chips & Guac",  price: 4.50 },
    ],
  },
  {
    id: "pizza-palace",
    name: "Pizza Palace",
    items: [
      { id: "margherita",  name: "Margherita Pizza",  price: 12.00 },
      { id: "pepperoni",   name: "Pepperoni Pizza",   price: 13.50 },
      { id: "garlic-bread",name: "Garlic Bread",      price: 4.00  },
      { id: "caesar",      name: "Caesar Salad",      price: 7.50  },
    ],
  },
  {
    id: "burger-barn",
    name: "Burger Barn",
    items: [
      { id: "classic",     name: "Classic Burger",    price: 8.50 },
      { id: "cheeseburger",name: "Cheeseburger",      price: 9.50 },
      { id: "veggie",      name: "Veggie Burger",     price: 8.00 },
      { id: "fries",       name: "Fries",             price: 3.50 },
    ],
  },
];

export function getRestaurant(id: string): Restaurant | undefined {
  return restaurants.find((r) => r.id === id);
}
