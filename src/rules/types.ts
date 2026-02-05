
export type RuleKey = 'carvematter/sort-fields' | 'carvematter/schema-validation';

export type RuleMessage = {
  message: string;
  line?: number;
  column?: number;
  fixable?: boolean;
}

export type Rule<TOptions = any, TKey extends RuleKey = RuleKey> = {
  key: TKey;
  description: string;
  severity: 'error' | 'warning' | 'off';
  check: <TData extends Record<string, unknown>>(data: TData, config: RuleConfig<TOptions, TKey>) => RuleMessage[] | null;
  fix?: <TData extends Record<string, unknown>>(data: TData, config: RuleConfig<TOptions, TKey>) => TData;
}

export type RuleConfig<TOptions = any, TKey extends RuleKey = RuleKey> = {
  key: TKey;
  severity: 'error' | 'warning' | 'off';
  options?: Partial<TOptions>;
}
