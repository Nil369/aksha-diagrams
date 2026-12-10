import domainsSpec from '../../language/specification/domains.json' with { type: 'json' };
import keywordsSpec from '../../language/specification/keywords.json' with { type: 'json' };
import parametersSpec from '../../language/specification/parameters.json' with { type: 'json' };
import primitivesSpec from '../../language/specification/primitives.json' with { type: 'json' };
import typesSpec from '../../language/specification/types.json' with { type: 'json' };

export interface DomainSpec {
  id: string;
  name: string;
  description: string;
  aliases: string[];
}

export interface DirectiveSpec {
  name: string;
  aliases: string[];
  description: string;
  syntax: string;
  valueType: string;
  examples: string[];
}

export interface ParamSpec {
  type: string;
  aliases?: string[];
  default?: unknown;
  required?: boolean;
  enum?: string;
  description?: string;
}

export interface PrimitiveSpec {
  name: string;
  domain: string;
  aliases: string[];
  isBlock?: boolean;
  isFullCanvas?: boolean;
  description: string;
  args: string[];
  params: Record<string, ParamSpec>;
  example: string;
}

export const LANGUAGE_SPEC = {
  version: primitivesSpec.version,
  domains: domainsSpec.domains as DomainSpec[],
  directives: keywordsSpec.directives as DirectiveSpec[],
  blockKeywords: keywordsSpec.blockKeywords as Array<{
    name: string;
    description: string;
    syntax: string;
  }>,
  literals: keywordsSpec.literals,
  fenceMeta: keywordsSpec.fenceMeta,
  comments: keywordsSpec.comments,
  valueTypes: typesSpec.primitives as Record<
    string,
    { description: string; pattern?: string; values?: string[]; examples?: string[] }
  >,
  enums: typesSpec.enums as Record<string, string[]>,
  commonParameters: parametersSpec.commonParameters as Record<string, ParamSpec>,
  primitives: primitivesSpec.primitives as unknown as PrimitiveSpec[],
};

export const PRIMITIVE_BY_NAME = new Map<string, PrimitiveSpec>();
export const DIRECTIVE_BY_NAME = new Map<string, DirectiveSpec>();
export const DOMAIN_ALIAS_MAP = new Map<string, string>();

for (const prim of LANGUAGE_SPEC.primitives) {
  PRIMITIVE_BY_NAME.set(prim.name.toLowerCase(), prim);
  for (const alias of prim.aliases ?? []) {
    PRIMITIVE_BY_NAME.set(alias.toLowerCase(), prim);
  }
}

for (const dir of LANGUAGE_SPEC.directives) {
  DIRECTIVE_BY_NAME.set(dir.name.toLowerCase(), dir);
  for (const alias of dir.aliases ?? []) {
    DIRECTIVE_BY_NAME.set(alias.toLowerCase(), dir);
  }
}

for (const dom of LANGUAGE_SPEC.domains) {
  DOMAIN_ALIAS_MAP.set(dom.id.toLowerCase(), dom.id);
  for (const alias of dom.aliases ?? []) {
    DOMAIN_ALIAS_MAP.set(alias.toLowerCase(), dom.id);
  }
}
