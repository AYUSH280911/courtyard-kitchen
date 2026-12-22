// Mitahara : The Courtyard Kitchen — menu read from the restaurant's own menu photos on Google Maps (Sep 2024).
// Item format: "Name|price"  or  "Name|p1/p2|Label1/Label2"  or  "Name|price||Choice A/Choice B"  (sizes and choices can go together)
// Tags after a "#": "Name#sweet|270". All dishes are vegetarian.
window.CK_MENU = [
  { group: 'Mitahara specials', id: 'spl-starter', name: 'Mitahara special starters', special: true, items:
    'Dahi ke Sholay#loved|250;Cheesy Paneer Finger|250;Paneer Tacos|290;Cheesy Potato Sticks|290;Cheese Corn Pockets|280' },
  { group: 'Mitahara specials', id: 'spl-paneer', name: 'Mitahara special paneer', special: true, items:
    'Paneer Chakori|280;Paneer Layer|280;Rawad Matka Paneer|300;Paneer Changezi|290;Paneer Dhekchi|290' },

  { group: 'Starters', id: 'soup', name: 'Soup', items:
    'Tomato Soup|110;Veg Manchow Soup|110;Hot & Sour Soup|110;Veg Clear Soup|110;Sweet Corn Soup|110;Lemon Coriander Soup|110;Cream of Mushroom Soup|110;Burnt Garlic Soup|110;Mint Pepper Soup|110;American Chopsuey|150' },
  { group: 'Starters', id: 'tandoor', name: 'Tandoor starter', items:
    'Tandoori Aloo|160;Tandoori Achari Aloo|180;Tandoori Aloo Najakat|200;Harabhara Kabab|200;Veg Seekh Kabab|200;Mushroom Tikka|200;Cheese Mushroom Tikka|250;Paneer Tikka|200;Paneer Achari Tikka|200;Paneer Pudina Tikka|200;Paneer Lasooni Tikka|200;Paneer Peri Peri Tikka|200;Paneer Kali Mirch Tikka|200;Paneer Malai Tikka|220;Paneer Beetroot Tikka|220;Paneer Smokey Tikka|220;Paneer Cheesy Tikka|250;Paneer Pahadi Kabab|220;Paneer Peshwari Kabab|220;Paneer Reshmi Kabab|220;Babycorn Tikka|250;Paneer Seekh Kabab|280;Kaju Seekh Kabab|280' },
  { group: 'Starters', id: 'chinese-starter', name: 'Chinese starter', items:
    'Veg Manchurian|180||Dry/Gravy;Gobi Manchurian / Chilly|180||Manchurian/Chilly;Potato Chilly|180;Honey Potato Chilly|180;Crispy Veg|180;Chana Roast / Chilly|190||Roast/Chilly;Corn Crispy / Chilly#loved|190||Crispy/Chilly;Veg Lollipop Shots|210;Mushroom Chilly|210;Mushroom 65|210;Garlic Butter Mushroom|250;Baby Corn Crispy / Chilly|220||Crispy/Chilly;Paneer Chilly|220||Dry/Gravy;Paneer 65|220;Paneer Majestic|230;Paneer Papadam|240;Paneer Kurkure|240;Paneer Dragon|250;Paneer Crispy|250;Paneer Tai Pai|250' },
  { group: 'Starters', id: 'spring-rolls', name: 'Spring rolls', items:
    'Veg Spring Roll|170;Kurkure Veg Spring Roll|190;Cheese Overloaded Spring Roll|190;Mushroom Garlic Spring Roll|190;Paneer Hi-Fi Spring Roll|190' },
  { group: 'Starters', id: 'rolls', name: 'Rolls', items:
    'Veg Rolls|100;Schezwan Aloo Rolls|100;Manchurian Rolls|120;Noodles Rolls|120;Mushroom Garlic Rolls|150;Paneer Hi Fi Rolls|150;Paneer Kathi Rolls|150;Tandoori Paneer Tikka Rolls|190' },
  { group: 'Starters', id: 'fries', name: 'Fries & pasta', items:
    'French Fries|100;Peri-Peri French Fries|110;Masala French Fries|120;Cheesy Masala French Fries|150;Masala Pasta|160;Cheese Masala Pasta|180;Red Sauce Pasta|220;White Sauce Pasta|240' },

  { group: 'Main course', id: 'paneer', name: 'Paneer', items:
    'Paneer Butter Masala#sweet|220;Paneer Do Pyaza|220;Paneer Kolhapuri|250;Palak Paneer|220;Paneer Kali Mirch|230;Paneer Hariyali|230;Paneer Hyderabadi Masala|230;Paneer Hara Bhara Masala|250;Paneer Lachhedaar|250;Paneer Tava|250;Paneer Lahori|250;Paneer Achari|250;Paneer Patiala|250;Paneer Angara|250;Paneer Toofani|250;Paneer Punjabi Tadka|250;Paneer Bhurji|250;Paneer Korma|250;Paneer Makhmali Korma#sweet|270;Shahi Paneer#sweet|270;Paneer Cheese Masala|270;Paneer Tokri Wala|270;Paneer Takatak|270;Paneer Rara|270;Paneer Pasanda|280;Paneer Tikka Butter Masala|280;Paneer Kaju|260;Paneer Mushroom|260;Paneer Lawabdar|260' },
  { group: 'Main course', id: 'sabz', name: 'Sabz bahar', items:
    'Jeera Aloo|150;Methi Aloo|150;Gobi Aloo Matar|160||Dry/Gravy;Mix Veg|170||Dry/Gravy;Tomato Chutney|150;Sev Tomato|150;Chana Masala|180;Pindi Chole|180;Veg Kadai|180;Veg Handi|180;Veg Deewani Handi|220;Veg Kolhapuri|180;Veg Jaipuri|180;Veg Toofani|180;Veg Rara|180;Tava Veg|180;Veg Bhuna Masala|220;Methi Matar Malai|240;Lehsuni Palak|220;Corn Palak|220;Veg Patiala|220;Veg Keema Masala|220;Aloo Dum Punjabi|220;Aloo Dum Kashmiri|240;Veg Chulbulli|240;Veg Jalfrezi|240' },
  { group: 'Main course', id: 'mushroom', name: 'Mushroom & kaju', items:
    'Matar Mushroom|220;Mushroom Do Pyaza|220;Mushroom Masala|220;Kaju Mushroom|250;Kaju Curry#sweet|260;Kaju Masala#spicy|260;Mushroom Bharwan Masala|260;Mushroom Tikka Masala|260;Mushroom Keema Masala|260' },
  { group: 'Main course', id: 'kofta', name: 'Kofta', items:
    'Veg Kofta|180;Punjabi Kofta|180;Malai Kofta|240;Paneer Kofta|240;Rajasthani Kofta|240' },
  { group: 'Main course', id: 'dal', name: 'Deevaan-a-dal', items:
    'Dal Fry|90/140|Half/Full;Dal Tadka|150||Tadka/Lehsooni/Jeera;Dal Kolhapuri|180;Dal Chakhna|200;Dal Makhani|230;Dal Mizaz|230;Dal Panchratan|250' },
  { group: 'Main course', id: 'thali', name: 'Thali (parcel only)', items:
    'Mitahara Thali|240' },

  { group: 'Breads & rice', id: 'bread', name: 'Indian bread', items:
    'Phulka|25||Plain/Butter/Ghee;Tandoori Roti|30||Plain/Butter;Mutthi Chur-Chur Roti|35;Plain Naan|35;Butter Naan|40;Garlic Naan|50;Lachha Paratha|40;Aloo / Paneer Naan|60||Aloo/Paneer;Missi Roti|60;Cheese Naan|80;Masala Kulcha|80||Aloo/Paneer/Mix;Kashmiri Naan|100;Bread Basket|180' },
  { group: 'Breads & rice', id: 'rice', name: 'Indian rice', items:
    'Plain Rice|70/100|Half/Full;Jeera Rice|80/120|Half/Full;Onion / Onion Tomato Jeera Rice|90/130|Half/Full|Onion/Onion Tomato;Masala Rice|150;Veg Pulao|180;Curd Rice|150;Dal Khichdi|170||Plain/Tadka;Vegetable Dal Khichdi|180' },
  { group: 'Breads & rice', id: 'biryani', name: 'Biryani', items:
    'Veg Biryani|200;Paneer Biryani|220;Veg Hyderabadi Biryani|220;Matka Rawad Biriyani|280' },

  { group: 'Chinese', id: 'fried-rice', name: 'Chinese fried rice', items:
    'Veg Fried Rice|140;Schezwan Fried Rice|150;Chilli Garlic Fried Rice|150;Ginger Garlic Fried Rice|150;Paneer / Manchurian / Mushroom Fried Rice|160||Paneer/Manchurian/Mushroom;Singaporean Rice|160;Hong Kong Rice|160;Mixed Fried Rice|180;Veg Triple Fried Rice|200' },
  { group: 'Chinese', id: 'noodles', name: 'Noodles', items:
    'Veg Noodles|140;Hakka Noodles|150;Schezwan Noodles|150;Chilli Garlic Noodles|150;Ginger Garlic Noodles|150;Singaporean Noodles|160;Hong Kong Noodles|160;Paneer / Manchurian / Mushroom Noodles|160||Paneer/Manchurian/Mushroom;Mixed Noodles|180;Triple Schezwan Noodles|180' },

  { group: 'Snacks', id: 'snacks', name: 'Snacks', items:
    'Upma|50;Poha|50;Bread Jam / Butter / Chocolate|50||Jam/Butter/Chocolate;Puri Sabji (4 pc)|70;Extra Puri (2 pc)|30;Chole Kulche|120;Chole Bhature (2 pcs)|120;Extra Bhature|40;Pakoda|110||Aloo/Gobi/Onion;Bread Pakoda|120;Paneer Pakoda|180;Masala Peanuts / Peanut Fry|150||Masala Peanuts/Peanut Fry;Kaju Fry|200;Plain Maggi|60;Veggie Maggi|90;Veggie Cheese Maggi|110;Cheese Balls|220;Mitahara Spl. Dry Maggi|120' },
  { group: 'Snacks', id: 'sides', name: 'Papad, raita & salad', items:
    'Dry / Fry Papad|20||Dry/Fry;Coin Papad|40;Frymes|40;Masala Papad|50;Papad ki Churi|60;Plain Curd|40;Plain Raita|40;Veg Raita|50;Boondi Raita|60;Plain Salad|40;Green Salad|60;Kachumber Salad|60;Cucumber Boat|80;Family Green Salad|90;Steam Corn Salad|90;Peanut Salad|90;Chick-pea Salad|90' },

  { group: 'Drinks & desserts', id: 'mocktails', name: 'Mocktails', items:
    'Blue Master|150;Kala Khatta|150;Virgin Mojito|120;Green Apple Mojito|150;Orange Mojito|150;Mango Mojito|150;Red Bull Mojito|190;Blue Berry Mojito|150;Strawberry Mojito|150;Fruit Punch|160;Kiwi Delight|150;Strawberry Delight|150;Kiwi Pineapple Delight|170;Guava Mary Spicy Mocktail|150;Pink Lady|150;Sunrise Mocktail|190;Fresh Lime|60/80|Water/Soda' },
  { group: 'Drinks & desserts', id: 'shakes', name: 'Shakes', items:
    'Vanilla Shake|150/190|Normal/Thick;Butterscotch Shake|150/190|Normal/Thick;Banana Shake|150/190|Normal/Thick;Mango Shake|150/190|Normal/Thick;Strawberry Shake|150/190|Normal/Thick;Chocolate Shake|150/190|Normal/Thick;Oreo Shake|160/220|Normal/Thick;KitKat Shake|160/220|Normal/Thick;Berry Berry Shake|160/220|Normal/Thick;5-Star Shake|180/240|Normal/Thick;Brownie Shake|190/250|Normal/Thick' },
  { group: 'Drinks & desserts', id: 'dessert', name: 'Dessert', items:
    'Gulab Jamun|60;Shahi Tukda|80;Ice-cream (single scoop)|70;Fried Ice-cream|120;Sizzling Brownie with Ice-cream|250' },
];

window.CK_NOTES = {
  'Mitahara Thali': '1 veg sabji, 1 paneer sabji, dal, 3 tawa roti, jeera rice, salad, raita, sweet',
  'Bread Basket': 'Tandoori roti, mini butter naan, missi roti, masala kulcha',
  'Dahi ke Sholay': 'Guests mention it most in Google reviews',
  'Corn Crispy / Chilly': 'Guests mention crispy corn often in Google reviews',
};

window.CK_TABLES = [
  ['T1','Arch hall'],['T2','Arch hall'],['T3','Arch hall'],['T4','Window side'],['T5','Window side'],['T6','Window side'],
  ['T7','Courtyard hut'],['T8','Courtyard hut'],['T9','Courtyard hut'],['T10','Garden lawn'],['T11','Garden lawn'],['T12','Garden lawn'],
];
