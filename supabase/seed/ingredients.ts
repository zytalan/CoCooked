/**
 * Starter slice of the curated ingredient table (D3). The spec targets ~300
 * dessert/baking/pantry items with USDA FDC names; this is the first ~70,
 * enough for the seed dishes. Format: name, category, flags, aliases, options.
 */
import { swapIngredients } from "./ingredients-swaps";
import { worldIngredients } from "./ingredients-world";

export type SeedIngredient = {
  name: string;
  category: string;
  flags?: string[];
  aliases?: string[];
  parent?: string;
  staple?: boolean;
};

const baseIngredients: SeedIngredient[] = [
  // dairy
  { name: "mascarpone", category: "dairy", flags: ["dairy"], aliases: ["mascarpone cheese"] },
  { name: "heavy cream", category: "dairy", flags: ["dairy"], aliases: ["double cream", "whipping cream", "cream", "heavy whipping cream", "35% cream"] },
  { name: "whole milk", category: "dairy", flags: ["dairy"], aliases: ["milk"] },
  { name: "butter", category: "fat", flags: ["dairy"], aliases: ["unsalted butter", "salted butter"] },
  { name: "cream cheese", category: "dairy", flags: ["dairy"] },
  { name: "greek yogurt", category: "dairy", flags: ["dairy"], aliases: ["greek yoghurt", "yogurt", "yoghurt"] },
  { name: "ricotta", category: "dairy", flags: ["dairy"] },
  { name: "coconut cream", category: "dairy-alt", aliases: [] },
  { name: "oat milk", category: "dairy-alt" },
  // eggs
  { name: "eggs", category: "egg", flags: ["egg"], aliases: ["egg", "large eggs", "large egg", "whole eggs"] },
  { name: "egg yolks", category: "egg", flags: ["egg"], aliases: ["egg yolk", "yolks", "yolk"], parent: "eggs" },
  { name: "egg whites", category: "egg", flags: ["egg"], aliases: ["egg white", "whites"], parent: "eggs" },
  // sweeteners
  { name: "sugar", category: "sweetener", aliases: ["granulated sugar", "white sugar", "caster sugar", "superfine sugar"] },
  { name: "brown sugar", category: "sweetener", aliases: ["light brown sugar", "dark brown sugar"], parent: "sugar" },
  { name: "powdered sugar", category: "sweetener", aliases: ["icing sugar", "confectioners sugar", "confectioners' sugar"], parent: "sugar" },
  { name: "honey", category: "sweetener" },
  { name: "maple syrup", category: "sweetener" },
  { name: "condensed milk", category: "sweetener", flags: ["dairy"], aliases: ["sweetened condensed milk"] },
  // flours, starches, leaveners
  { name: "all-purpose flour", category: "flour", flags: ["gluten"], aliases: ["flour", "plain flour", "ap flour"] },
  { name: "cornstarch", category: "starch", aliases: ["cornflour", "corn starch"] },
  { name: "baking powder", category: "leavener" },
  { name: "baking soda", category: "leavener", aliases: ["bicarbonate of soda", "bicarb"] },
  { name: "glutinous rice flour", category: "flour", aliases: ["sweet rice flour", "mochiko"] },
  { name: "almond flour", category: "flour", flags: ["nut"], aliases: ["ground almonds", "almond meal"] },
  // biscuits and cakes
  { name: "ladyfingers", category: "biscuit", flags: ["gluten", "egg"], aliases: ["savoiardi", "lady fingers", "sponge fingers", "ladyfinger"] },
  { name: "digestive biscuits", category: "biscuit", flags: ["gluten"], aliases: ["graham crackers", "digestives"] },
  // chocolate, coffee, tea
  { name: "dark chocolate", category: "chocolate", aliases: ["bittersweet chocolate", "semisweet chocolate", "70% chocolate"] },
  { name: "milk chocolate", category: "chocolate", flags: ["dairy"] },
  { name: "white chocolate", category: "chocolate", flags: ["dairy"] },
  { name: "chocolate chips", category: "chocolate", aliases: ["chocolate chunks"], parent: "dark chocolate" },
  { name: "cocoa powder", category: "chocolate", aliases: ["cocoa", "unsweetened cocoa powder", "dutch-process cocoa"] },
  { name: "espresso", category: "coffee", aliases: ["strong coffee", "brewed espresso", "coffee", "brewed coffee"] },
  { name: "instant coffee", category: "coffee", aliases: ["instant espresso powder", "espresso powder"] },
  { name: "matcha", category: "tea", aliases: ["matcha powder", "green tea powder"] },
  // alcohol
  { name: "marsala", category: "alcohol", flags: ["alcohol"], aliases: ["marsala wine", "sweet marsala"] },
  { name: "rum", category: "alcohol", flags: ["alcohol"] },
  { name: "dark rum", category: "alcohol", flags: ["alcohol"], parent: "rum" },
  { name: "coffee liqueur", category: "alcohol", flags: ["alcohol"], aliases: ["kahlua", "kahlúa"] },
  { name: "amaretto", category: "alcohol", flags: ["alcohol"] },
  { name: "brandy", category: "alcohol", flags: ["alcohol"], aliases: ["cognac"] },
  // flavourings
  { name: "vanilla extract", category: "flavouring", flags: ["alcohol"], aliases: ["vanilla", "pure vanilla extract"] },
  { name: "vanilla bean", category: "flavouring", aliases: ["vanilla pod", "vanilla bean paste"] },
  { name: "lemon zest", category: "flavouring", aliases: ["zest of 1 lemon", "grated lemon zest"] },
  { name: "lemon juice", category: "fruit", aliases: ["juice of 1 lemon", "fresh lemon juice"] },
  { name: "orange zest", category: "flavouring" },
  { name: "cinnamon", category: "spice", aliases: ["ground cinnamon"] },
  { name: "salt", category: "seasoning", staple: true, aliases: ["fine salt", "sea salt", "flaky salt", "kosher salt"] },
  { name: "water", category: "liquid", staple: true, aliases: ["hot water", "cold water", "boiling water"] },
  { name: "ice", category: "liquid", staple: true },
  // setting agents
  { name: "gelatin", category: "setting", flags: ["meat"], aliases: ["gelatine", "gelatin sheets", "powdered gelatin", "leaf gelatin"] },
  { name: "agar", category: "setting", aliases: ["agar agar", "agar-agar", "agar powder"] },
  // fruit, nuts
  { name: "bananas", category: "fruit", aliases: ["banana", "ripe bananas", "ripe banana"] },
  { name: "strawberries", category: "fruit", aliases: ["strawberry"] },
  { name: "raspberries", category: "fruit", aliases: ["raspberry"] },
  { name: "mixed berries", category: "fruit", aliases: ["berries"] },
  { name: "walnuts", category: "nut", flags: ["nut"], aliases: ["walnut", "chopped walnuts"] },
  { name: "pecans", category: "nut", flags: ["nut"], aliases: ["pecan"] },
  { name: "hazelnuts", category: "nut", flags: ["nut"], aliases: ["hazelnut"] },
  { name: "peanut butter", category: "nut", flags: ["peanut"] },
  { name: "sesame seeds", category: "seed", flags: ["sesame"], aliases: ["sesame"] },
  // fats and oils
  { name: "neutral oil", category: "fat", aliases: ["vegetable oil", "canola oil", "sunflower oil"] },
  { name: "coconut oil", category: "fat" },
  { name: "brown butter", category: "fat", flags: ["dairy"], aliases: ["browned butter"], parent: "butter" },
];

export const seedIngredients: SeedIngredient[] = [...baseIngredients, ...worldIngredients, ...swapIngredients];
