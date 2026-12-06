/**
 * Ingredients that exist mainly as swap targets (supabase/seed/substitutions.ts),
 * so a "make it vegan / gluten-free" draft still matches every line and its
 * labels stay right. Flags follow the same rules as ingredients-world.ts.
 */
import type { SeedIngredient } from "./ingredients";

export const swapIngredients: SeedIngredient[] = [
  // egg
  { name: "pasteurized eggs", category: "egg-pasteurized", flags: ["egg"], aliases: ["pasteurised eggs", "pasteurized egg", "pasteurized egg yolks", "pasteurised egg yolks", "pasteurized egg whites", "liquid pasteurized egg"] },
  { name: "ground flaxseed", category: "seed", aliases: ["flax meal", "ground flax", "ground linseed", "flaxseed meal"] },
  { name: "aquafaba", category: "egg-alt", aliases: ["chickpea water", "chickpea brine"] },
  { name: "egg-free sponge fingers", category: "biscuit", flags: ["gluten"], aliases: ["eggless ladyfingers", "vegan ladyfingers", "egg-free ladyfingers"] },
  { name: "gluten-free ladyfingers", category: "biscuit", flags: ["egg"], aliases: ["gluten free ladyfingers", "gluten-free savoiardi"] },
  // dairy alternatives
  { name: "vegan butter", category: "fat", aliases: ["plant butter", "plant-based butter", "dairy-free butter", "vegan block butter"] },
  { name: "oat cream", category: "dairy-alt", aliases: ["oat cooking cream", "oat whipping cream"] },
  { name: "soy milk", category: "dairy-alt", flags: ["soy"], aliases: ["soya milk", "soy drink"] },
  { name: "coconut yogurt", category: "dairy-alt", aliases: ["coconut yoghurt", "dairy-free yogurt", "plant-based yogurt"] },
  { name: "vegan cream cheese", category: "dairy-alt", aliases: ["dairy-free cream cheese", "plant-based cream cheese"] },
  { name: "vegan cheese", category: "dairy-alt", aliases: ["dairy-free cheese", "plant-based cheese", "vegan mozzarella", "vegan cheddar"] },
  { name: "nutritional yeast", category: "seasoning", aliases: ["nooch", "yeast flakes"] },
  { name: "dairy-free chocolate", category: "chocolate", aliases: ["vegan chocolate", "dairy-free dark chocolate"] },
  { name: "coconut condensed milk", category: "dairy-alt", aliases: ["condensed coconut milk", "vegan condensed milk"] },
  { name: "cashews", category: "nut", flags: ["nut"], aliases: ["cashew nuts", "raw cashews", "cashew"] },
  // meat and fish alternatives
  { name: "tempeh", category: "tofu", flags: ["soy"] },
  { name: "king oyster mushrooms", category: "vegetable", aliases: ["king oyster mushroom", "eryngii"] },
  { name: "mushroom stock", category: "stock", aliases: ["mushroom broth"] },
  { name: "kombu dashi", category: "stock", aliases: ["vegan dashi", "kelp stock", "shiitake dashi"] },
  { name: "vegan fish sauce", category: "sauce", flags: ["soy"], aliases: ["vegetarian fish sauce", "plant-based fish sauce"] },
  { name: "mushroom oyster sauce", category: "sauce", flags: ["soy", "gluten"], aliases: ["vegetarian oyster sauce", "vegan oyster sauce", "mushroom stir-fry sauce"] },
  { name: "vegan worcestershire sauce", category: "sauce", flags: ["gluten"], aliases: ["vegetarian worcestershire sauce"] },
  { name: "vegan kimchi", category: "pickle", aliases: ["vegetarian kimchi", "fish-free kimchi"] },
  { name: "smoked tofu", category: "tofu", flags: ["soy"] },
  { name: "vegan sausage", category: "meat-alt", flags: ["soy", "gluten"], aliases: ["plant-based sausage", "vegetarian sausage"] },
  { name: "plant-based mince", category: "meat-alt", flags: ["soy"], aliases: ["vegan mince", "vegetarian mince", "plant-based ground beef", "meat-free mince"] },
  { name: "chickpeas", category: "legume", aliases: ["garbanzo beans", "canned chickpeas", "chickpea"] },
  // gluten alternatives
  { name: "gluten-free flour", category: "flour", aliases: ["gluten free flour", "gluten-free flour blend", "1:1 gluten-free flour", "gluten-free all-purpose flour"] },
  { name: "tamari", category: "sauce", flags: ["soy"], aliases: ["gluten-free soy sauce", "gluten free soy sauce"] },
  { name: "gluten-free pasta", category: "pasta", aliases: ["gluten free pasta", "gluten-free spaghetti", "rice pasta", "corn pasta"] },
  { name: "rice noodles", category: "noodle", aliases: ["rice vermicelli", "rice stick noodles", "flat rice noodles", "pho noodles"] },
  { name: "gluten-free bread", category: "bread", aliases: ["gluten free bread", "gluten-free buns", "gluten-free burger buns"] },
  { name: "gluten-free breadcrumbs", category: "bread", aliases: ["gluten free breadcrumbs", "gluten-free panko"] },
  { name: "gluten-free biscuits", category: "biscuit", aliases: ["gluten-free digestives", "gluten-free graham crackers"] },
  { name: "rice paper", category: "wrapper", aliases: ["rice paper wrappers", "spring roll rice paper"] },
  { name: "gluten-free gochujang", category: "sauce", flags: ["soy"], aliases: ["gluten free gochujang"] },
  { name: "vegan puff pastry", category: "pastry", flags: ["gluten"], aliases: ["dairy-free puff pastry", "plant-based puff pastry"] },
  { name: "gluten-free puff pastry", category: "pastry", flags: ["dairy", "egg"], aliases: ["gluten free puff pastry"] },
  { name: "vegan shortcrust pastry", category: "pastry", flags: ["gluten"], aliases: ["dairy-free shortcrust pastry", "vegan pie crust"] },
  { name: "gluten-free shortcrust pastry", category: "pastry", flags: ["dairy", "egg"], aliases: ["gluten free shortcrust pastry", "gluten-free pie crust"] },
  // nut alternatives
  { name: "sunflower seeds", category: "seed", aliases: ["sunflower kernels", "toasted sunflower seeds"] },
  { name: "pumpkin seeds", category: "seed", aliases: ["pepitas"] },
  { name: "sunflower seed butter", category: "seed", aliases: ["sunbutter", "sunflower butter"] },
  { name: "toasted oats", category: "grain", flags: ["gluten"], aliases: ["rolled oats", "oats", "oat flakes"] },
  // alcohol alternatives
  { name: "white grape juice", category: "juice", aliases: ["grape juice"] },
  { name: "apple juice", category: "juice", aliases: ["unsweetened apple juice"] },
  { name: "red grape juice", category: "juice", aliases: ["dark grape juice"] },
  { name: "alcohol-free vanilla", category: "flavouring", aliases: ["alcohol-free vanilla extract", "vanilla powder", "glycerin vanilla"] },
  { name: "coffee syrup", category: "flavouring", aliases: ["espresso syrup"] },
  { name: "alcohol-free rum flavouring", category: "flavouring", aliases: ["alcohol-free rum flavoring", "rum flavour drops"] },
];
