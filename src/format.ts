import { Rule, RuleConfig } from "./rules/types";
import { RULES, Rules } from "./rules";

function cleanup<TData extends Record<string, unknown>>(frontmatter: TData): TData {
  if (!frontmatter) return frontmatter;
  Object.keys(frontmatter).forEach(key => {
    // Remove null values
    if (frontmatter[key] === null) {
      delete frontmatter[key];
    }
  });

  return frontmatter;
}

function formatRule<T extends Record<string, unknown>>(data: T, rule: Rule, config: RuleConfig): T {
  if (!rule.fix || config.severity === 'off' || (!config.severity && rule.severity === 'off')) {
    return data;
  }

  return rule.fix(data, config as RuleConfig<typeof rule.key>);
}

export function format<T extends Record<string, unknown>>(data: T, rules: Rules): T {
  let result = cleanup(data);

  for (const rule of RULES) {
    result = formatRule(result, rule, rules?.[rule.key] || {
      severity: rule.severity,
    });
  }

  return result;
}
