export type YamlValue = string | number | boolean | null | YamlValue[] | { [key: string]: YamlValue };
export function parseYaml(source: string, filename?: string): YamlValue;
