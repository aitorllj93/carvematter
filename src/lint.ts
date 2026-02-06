import { RULES, Rules } from "./rules";
import { Rule, RuleConfig, RuleMessage } from "./rules/types";

export type LintResult = {
  errors: RuleMessage[];
  warnings: RuleMessage[];
  valid: boolean;
  fixable: boolean;
}

function lintRule(data: Record<string, unknown>, rule: Rule, config: RuleConfig): LintResult {
  if (config.severity === 'off' || (!config.severity && rule.severity === 'off')) {
    return { errors: [], warnings: [], valid: true, fixable: false };
  }

  const messages = rule.check(data, config as RuleConfig<typeof rule.key>);
  const fixable = messages ? messages.every(m => m.fixable) : false;

  return {
    errors: messages || [],
    warnings: [],
    valid: config.severity !== 'error' || !messages || messages?.length === 0,
    fixable,
  };
}

export function lint<TData extends Record<string, unknown>>(data: TData, rules?: Rules): LintResult {
  const result: LintResult = {
    errors: [],
    warnings: [],
    valid: true,
    fixable: false,
  };

  for (const rule of RULES) {
    const ruleResult = lintRule(data, rule, rules?.[rule.key] || {
      severity: rule.severity,
    });

    result.errors.push(...ruleResult.errors);
    result.warnings.push(...ruleResult.warnings);
    result.valid = result.valid && ruleResult.valid;
    // If any rule is fixable, the result is fixable
    result.fixable = result.fixable || ruleResult.fixable;
  }

  return result;
}
