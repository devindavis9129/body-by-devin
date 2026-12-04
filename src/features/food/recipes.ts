// Food tab: the starter recipes.
//
// Ten come from NIH's Keep the Beat collection (National Heart, Lung, and
// Blood Institute). NHLBI text is public domain; each one must carry the
// credit line below and stay in a healthy-eating context. Don't use the
// Keep the Beat logo (that needs NHLBI's approval). Two are plain basics
// written for this app. Steps are lightly shortened; amounts and times
// are as published. Tags use the Food card's tags so "Log this" and the
// culprit filter work. Protein grams are NHLBI's per-serving numbers
// (basics: about 6 g per large egg).
import type { FoodTag, MealSlot } from '../../data';

export const NHLBI_CREDIT = 'Recipe courtesy of Keep the Beat™, National Heart, Lung, and Blood Institute.';
const NHLBI = 'https://www.nhlbi.nih.gov/health/heart-healthy-living/healthy-foods/healthy-eating-recipes/';

export interface Recipe {
  id: string;
  name: string;
  slot: MealSlot;
  /** quick = about 30 minutes or less. batch = makes several servings to keep. */
  kind: 'quick' | 'batch';
  prepMin: number;
  cookMin: number;
  servings: number;
  servingSize: string;
  /** Per serving. null when the source doesn't list it. */
  proteinGrams: number | null;
  tags: FoodTag[];
  ingredients: string[];
  steps: string[];
  tip?: string;
  /** NHLBI cookbook name, or null for the app's own basics. */
  cookbook: string | null;
  url: string | null;
}

export const RECIPES: Recipe[] = [
  {
    id: 'strawberry-banana-parfait',
    name: 'Strawberry Banana Yogurt Parfait',
    slot: 'breakfast',
    kind: 'quick',
    prepMin: 10,
    cookMin: 0,
    servings: 8,
    servingSize: '1 parfait (1 cup)',
    proteinGrams: 6,
    tags: ['dairy', 'fruit', 'gluten', 'sugar'],
    ingredients: [
      '4 cups fat-free, no-sugar-added vanilla yogurt',
      '2 large bananas, sliced (about 2 cups)',
      '2 cups fresh strawberries, sliced (or thawed frozen)',
      '2 cups crumbled graham crackers',
      '½ cup fat-free whipped topping (optional)',
    ],
    steps: [
      'In each glass, layer 1 Tbsp yogurt, 1 Tbsp banana, 1 Tbsp strawberries, and ¼ cup graham cracker crumbs.',
      'Repeat the layers.',
      'Top each with a rounded Tbsp of whipped topping, if you like.',
      'Serve right away, or cover and chill up to 2 hours.',
    ],
    tip: 'Making just one? Use about ½ cup yogurt, a few slices of banana and berries, and ¼ cup crumbs.',
    cookbook: 'Delicious Heart Healthy Latino Recipes',
    url: `${NHLBI}strawberry-banana-yogurt-parfait`,
  },
  {
    id: 'summer-breeze-smoothie',
    name: 'Summer Breeze Smoothie',
    slot: 'breakfast',
    kind: 'quick',
    prepMin: 5,
    cookMin: 0,
    servings: 3,
    servingSize: '1 cup',
    proteinGrams: 6,
    tags: ['dairy', 'fruit'],
    ingredients: [
      '1 cup nonfat plain yogurt',
      '6 medium strawberries',
      '1 cup crushed pineapple, canned in juice',
      '1 medium banana',
      '1 tsp vanilla extract',
      '4 ice cubes',
    ],
    steps: ['Blend everything until smooth.', 'Serve in chilled glasses.'],
    cookbook: 'Heart Healthy Home Cooking African American Style',
    url: `${NHLBI}summer-breeze-smoothie`,
  },
  {
    id: 'veggie-egg-scramble',
    name: 'Veggie Egg Scramble',
    slot: 'breakfast',
    kind: 'quick',
    prepMin: 5,
    cookMin: 5,
    servings: 1,
    servingSize: '2 eggs plus veggies',
    proteinGrams: 13,
    tags: ['protein', 'veggies'],
    ingredients: [
      '2 large eggs',
      '½ cup chopped veggies (spinach, peppers, mushrooms, tomato, whatever you have)',
      '1 tsp oil or cooking spray',
      'Pinch of black pepper',
    ],
    steps: [
      'Heat the oil in a small nonstick pan over medium heat.',
      'Cook the veggies 2 to 3 minutes until soft.',
      'Beat the eggs with the pepper, pour them in, and stir gently until set with no runny parts.',
    ],
    tip: 'Add a slice of whole-grain toast or a piece of fruit to round it out.',
    cookbook: null,
    url: null,
  },
  {
    id: 'chicken-salad',
    name: 'Chicken Salad',
    slot: 'lunch',
    kind: 'batch',
    prepMin: 10,
    cookMin: 20,
    servings: 5,
    servingSize: '¾ cup',
    proteinGrams: 27,
    tags: ['protein'],
    ingredients: [
      '3¼ cups cubed cooked boneless, skinless chicken breast',
      '¼ cup chopped celery',
      '1 Tbsp lemon juice',
      '½ tsp onion powder',
      '⅛ tsp salt (optional)',
      '3 Tbsp reduced-fat mayonnaise',
    ],
    steps: [
      'Bake the chicken, cut it into cubes, and chill it.',
      'Mix the rest of the ingredients in a large bowl, then stir in the chicken.',
    ],
    tip: 'Leave out the salt to cut sodium further.',
    cookbook: 'Stay Young At Heart',
    url: `${NHLBI}chicken-salad`,
  },
  {
    id: 'tuna-chickpea-spinach',
    name: 'Grilled Tuna with Chickpea and Spinach Salad',
    slot: 'lunch',
    kind: 'quick',
    prepMin: 25,
    cookMin: 20,
    servings: 4,
    servingSize: '1 tuna steak plus 1 cup salad',
    proteinGrams: 31,
    tags: ['protein', 'veggies', 'beans', 'onion-garlic'],
    ingredients: [
      'Tuna: 1 Tbsp olive or canola oil',
      'Tuna: 1 Tbsp minced garlic (2 to 3 cloves)',
      'Tuna: 2 Tbsp lemon juice',
      'Tuna: 1 Tbsp fresh oregano, minced (or 1 tsp dried)',
      'Tuna: 12 oz tuna steak, cut into 4 pieces (3 oz each)',
      'Salad: ½ can (15½ oz) low-sodium chickpeas, drained and rinsed',
      'Salad: ½ bag (10 oz) leaf spinach, rinsed and dried',
      'Salad: 1 Tbsp lemon juice',
      'Salad: 1 medium tomato, cut into wedges',
      'Salad: ⅛ tsp salt and ⅛ tsp black pepper',
    ],
    steps: [
      'Heat a grill pan or broiler to high (broiler rack about 3 inches from the heat).',
      'Mix the oil, garlic, lemon juice, and oregano. Brush it on the tuna and let it sit 5 to 10 minutes.',
      'Toss the salad ingredients together. It keeps up to 2 hours in the fridge.',
      'Grill or broil the tuna 3 to 4 minutes per side, until it flakes easily (145 °F inside).',
      'Serve each tuna steak over 1 cup of salad.',
    ],
    tip: 'Good with quinoa seasoned with paprika and cumin.',
    cookbook: 'Deliciously Healthy Dinners',
    url: `${NHLBI}grilled-tuna-chickpea-and-spinach`,
  },
  {
    id: 'lentil-soup',
    name: 'Lentil Soup',
    slot: 'lunch',
    kind: 'batch',
    prepMin: 15,
    cookMin: 90,
    servings: 11,
    servingSize: '1 cup',
    proteinGrams: 9,
    tags: ['protein', 'beans', 'veggies', 'onion-garlic'],
    ingredients: [
      '2 Tbsp olive oil',
      '2 medium carrots, diced',
      '2 medium celery stalks, chopped',
      '1 small yellow onion, chopped',
      '2 garlic cloves, minced',
      '1 tsp dried oregano',
      '1 tsp dried basil',
      '½ tsp black pepper',
      '2 cups dry lentils',
      '1 can (14.5 oz) crushed tomatoes',
      '2 cups vegetable broth',
      '6½ cups water',
    ],
    steps: [
      'Heat the oil in a big pot over medium heat. Cook the carrots, celery, and onion until the onion is soft.',
      'Add the garlic, oregano, basil, and pepper. Cook 2 minutes.',
      'Stir in the lentils and tomatoes, then the broth and water.',
      'Cover, bring to a boil, then lower the heat and simmer at least 1 hour, until the lentils are tender.',
      'Keep leftovers in the fridge. It tastes better the next day.',
    ],
    cookbook: 'Delicious Heart Healthy Latino Recipes',
    url: `${NHLBI}lentil-soup`,
  },
  {
    id: 'chicken-creole',
    name: '20-Minute Chicken Creole',
    slot: 'dinner',
    kind: 'quick',
    prepMin: 15,
    cookMin: 20,
    servings: 4,
    servingSize: '1½ cups',
    proteinGrams: 30,
    tags: ['protein', 'veggies', 'onion-garlic', 'spicy'],
    ingredients: [
      '12 oz boneless, skinless chicken breast, cut into thin strips',
      '1 cup canned whole peeled tomatoes, chopped',
      '1 cup chili sauce (lowest sodium you can find)',
      '1½ cups chopped green bell pepper',
      '1½ cups chopped celery',
      '¼ cup chopped onion',
      '1 Tbsp minced garlic (2 to 3 cloves)',
      '1 Tbsp fresh basil (or 1 tsp dried)',
      '1 Tbsp fresh parsley (or 1 tsp dried)',
      '¼ tsp crushed red pepper',
      '¼ tsp salt',
      'Cooking spray',
    ],
    steps: [
      'Spray a sauté pan and heat it over high heat.',
      'Cook the chicken 3 to 5 minutes, stirring. Lower the heat.',
      'Add everything else (tomatoes with their juice). Bring to a boil, then lower to a simmer.',
      'Cover and simmer 10 minutes.',
    ],
    tip: 'Serve over rice.',
    cookbook: 'Deliciously Healthy Dinners',
    url: `${NHLBI}20-minute-chicken-creole`,
  },
  {
    id: 'baked-salmon-dijon',
    name: 'Baked Salmon Dijon',
    slot: 'dinner',
    kind: 'quick',
    prepMin: 10,
    cookMin: 20,
    servings: 6,
    servingSize: '4 oz salmon',
    proteinGrams: 27,
    tags: ['protein', 'dairy'],
    ingredients: [
      '1 cup fat-free sour cream',
      '2 tsp dried dill',
      '3 Tbsp scallions (green onions), finely chopped',
      '2 Tbsp Dijon mustard',
      '2 Tbsp lemon juice',
      '1½ lb salmon fillet, cut into 6 pieces (4 oz each)',
      '½ tsp garlic powder',
      '½ tsp black pepper',
      'Cooking spray',
    ],
    steps: [
      'Heat the oven to 400 °F.',
      'Whisk the sour cream, dill, scallions, mustard, and lemon juice.',
      'Spray a baking sheet. Lay the salmon skin side down, sprinkle with garlic powder and pepper, and spread the sauce on top.',
      'Bake about 20 minutes, until it flakes easily at the thickest part (145 °F inside).',
      'Serve right away.',
    ],
    cookbook: 'Deliciously Healthy Dinners',
    url: `${NHLBI}baked-salmon-dijon`,
  },
  {
    id: 'turkey-bolognese',
    name: 'Turkey Bolognese with Shell Pasta',
    slot: 'dinner',
    kind: 'batch',
    prepMin: 5,
    cookMin: 35,
    servings: 4,
    servingSize: 'about 2 cups',
    proteinGrams: 35,
    tags: ['protein', 'gluten', 'veggies', 'onion-garlic', 'dairy'],
    ingredients: [
      '1 cup chopped onion',
      '½ cup chopped celery',
      '1 cup thinly sliced or shredded carrots',
      '1 Tbsp minced garlic (2 to 3 cloves)',
      '1 Tbsp olive oil',
      '12 oz 99% lean ground turkey',
      '1 tsp anise seed',
      '¼ tsp salt',
      '8 oz medium shell pasta',
      '4 Tbsp no-salt-added tomato paste',
      '½ cup shredded Parmesan cheese',
      'Optional: 1½ cups dry red wine and ½ oz dried porcini mushrooms',
    ],
    steps: [
      'Optional: boil the wine, stir in broken-up mushrooms, cover, and simmer 20 minutes.',
      'Finely chop the onion, celery, carrots, and garlic (or pulse in a food processor).',
      'Bring 3 quarts of water to a boil for the pasta.',
      'Heat the oil in a large nonstick pan over medium-high. Crumble in the turkey with the anise seed and salt. Brown 5 to 10 minutes.',
      'Cook the pasta for the shortest time on the box (about 10 to 12 minutes).',
      'Add the veggies to the turkey, lower to medium, and cook 10 minutes until soft. Stir in the tomato paste and simmer 5 to 10 minutes.',
      'Optional: strain the mushrooms, pour the leftover wine into the sauce, chop the mushrooms, stir them in, and simmer 10 to 15 minutes.',
      'Drain the pasta and stir it into the sauce (turkey should reach 165 °F).',
      'Split into 4 plates and top each with 2 Tbsp Parmesan.',
    ],
    tip: 'Good with sliced tomatoes and cucumbers with balsamic vinegar.',
    cookbook: 'Deliciously Healthy Dinners',
    url: `${NHLBI}turkey-bolognese-shell-pasta`,
  },
  {
    id: 'mango-shake',
    name: 'Mango Shake',
    slot: 'snack',
    kind: 'quick',
    prepMin: 5,
    cookMin: 0,
    servings: 4,
    servingSize: '¾ cup',
    proteinGrams: 5,
    tags: ['dairy', 'fruit'],
    ingredients: [
      '2 cups low-fat (1%) milk',
      '4 Tbsp frozen mango juice (or 1 fresh pitted mango)',
      '1 small banana',
      '2 ice cubes',
    ],
    steps: ['Blend everything until foamy. Serve right away.'],
    tip: 'Swap the mango for orange juice, papaya, or strawberries.',
    cookbook: 'Delicious Heart Healthy Latino Recipes',
    url: `${NHLBI}mango-shake`,
  },
  {
    id: 'rainbow-fruit-salad',
    name: 'Rainbow Fruit Salad',
    slot: 'snack',
    kind: 'batch',
    prepMin: 20,
    cookMin: 0,
    servings: 12,
    servingSize: '4 oz',
    proteinGrams: null,
    tags: ['fruit', 'sugar'],
    ingredients: [
      'Salad: 1 large mango, peeled and diced',
      'Salad: 2 cups fresh blueberries',
      'Salad: 2 bananas, sliced',
      'Salad: 2 cups fresh strawberries, halved',
      'Salad: 2 cups seedless grapes',
      'Salad: 2 nectarines, peeled and sliced',
      'Salad: 1 kiwi, peeled and sliced',
      'Sauce: ⅓ cup unsweetened orange juice',
      'Sauce: 2 Tbsp lemon juice',
      'Sauce: 1½ Tbsp honey',
      'Sauce: ¼ tsp ground ginger',
      'Sauce: dash of nutmeg',
    ],
    steps: ['Mix the fruit in a large bowl.', 'Stir the sauce ingredients together in a small bowl.', 'Pour the sauce over the fruit right before serving.'],
    tip: 'Pair it with a protein (eggs, yogurt) to make it a real snack.',
    cookbook: 'Stay Young At Heart',
    url: `${NHLBI}rainbow-fruit-salad`,
  },
  {
    id: 'hard-boiled-eggs',
    name: 'Hard-Boiled Eggs',
    slot: 'snack',
    kind: 'batch',
    prepMin: 2,
    cookMin: 15,
    servings: 6,
    servingSize: '2 eggs',
    proteinGrams: 13,
    tags: ['protein'],
    ingredients: ['12 large eggs', 'Water', 'Ice'],
    steps: [
      'Put the eggs in a pot in one layer and cover with cold water by about an inch.',
      'Bring to a boil, then turn off the heat, cover, and let them sit 10 to 12 minutes.',
      'Move them to a bowl of ice water for a few minutes, then peel or keep in the shell.',
      'Keep them in the fridge and eat within a week.',
    ],
    tip: 'Grab two with a piece of fruit for an easy protein snack.',
    cookbook: null,
    url: null,
  },
];

export const findRecipe = (id: string | undefined) => RECIPES.find((r) => r.id === id);

/** Recipes that skip every tag in `avoid`, in list order. */
export function filterRecipes(list: Recipe[], slot: 'all' | MealSlot, avoid: FoodTag[]): Recipe[] {
  return list.filter((r) => (slot === 'all' || r.slot === slot) && !r.tags.some((t) => avoid.includes(t)));
}

/** "Quick · 25 min" or "Batch · 1 hr 45 min, makes 11" */
export function recipeMeta(r: Recipe): string {
  const total = r.prepMin + r.cookMin;
  const time = total >= 60 ? `${Math.floor(total / 60)} hr${total % 60 ? ` ${total % 60} min` : ''}` : `${total} min`;
  return r.kind === 'quick' ? `Quick · ${time}` : `Batch · ${time}, makes ${r.servings}`;
}
