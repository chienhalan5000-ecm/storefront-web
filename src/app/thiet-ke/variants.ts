import type { Group, Variant } from './catalogue.ts';

/** One entry per group, in the order of the groups; `undefined` where nothing is chosen yet. */
export type Choice = (string | undefined)[];

export function findVariant(variants: Variant[], choice: Choice): Variant | undefined {
  return variants.find(({ values }) => values.every((value, group) => value === choice[group]));
}

/** Is there something in stock with this value and with what is chosen in the other groups? */
export function canChoose(variants: Variant[], choice: Choice, group: number, value: string): boolean {
  return variants.some(
    ({ values, stock }) =>
      stock > 0 && values.every((own, position) => own === (position === group ? value : (choice[position] ?? own))),
  );
}

export function missingGroups(groups: Group[], choice: Choice): string[] {
  return groups.filter((_, group) => choice[group] === undefined).map(({ name }) => name);
}
