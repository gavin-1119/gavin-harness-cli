export interface RecipeStep {
    readonly name: string;
    readonly prompt: string;
    readonly validate: readonly string[];
}
export interface HarnessRecipe {
    readonly version: 1;
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly source: string;
    readonly stopOnValidationFailure: boolean;
    readonly steps: readonly RecipeStep[];
}
export declare class RecipeRegistry {
    readonly directories: readonly string[];
    constructor(cwd: string, dshHome?: string, root?: string);
    list(): Promise<readonly HarnessRecipe[]>;
    get(id: string): Promise<HarnessRecipe | undefined>;
}
export declare function renderRecipePrompt(step: RecipeStep, cwd: string, input: string): string;
export declare function formatRecipeList(recipes: readonly HarnessRecipe[]): string;
export declare function formatRecipe(recipe: HarnessRecipe): string;
//# sourceMappingURL=recipes.d.ts.map