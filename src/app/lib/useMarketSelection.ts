import { useEffect, useState } from 'react';
import { type ApiOptions, getMarkets, getOptions } from './api';

type Selection = ApiOptions['defaults'];

function choose(values: string[], preferred?: string) {
  return preferred && values.includes(preferred) ? preferred : values[0] ?? '';
}

export function useMarketSelection(onError: (message: string) => void) {
  const [options, setOptions] = useState<ApiOptions | null>(null);
  const [requested, setRequested] = useState<Partial<Selection>>({});
  const [legacyMarkets, setLegacyMarkets] = useState({ group: '', names: [] as string[] });

  useEffect(() => {
    let active = true;
    getOptions().then((data) => {
      if (active) setOptions(data);
    }).catch((err) => { if (active) onError(err.message); });
    return () => { active = false; };
  }, [onError]);

  const desired = { ...options?.defaults, ...requested };
  const marketGroup = choose(options?.market_groups ?? [], desired.market_group);

  useEffect(() => {
    if (!options || options.market_names_by_group || !marketGroup || marketGroup === options.defaults.market_group) return;
    let active = true;
    getMarkets({ market_group: marketGroup, limit: 100 }).then(({ items }) => {
      const names = Array.from(new Set(items.map((item) => item.market_name))).sort();
      if (active) setLegacyMarkets({ group: marketGroup, names });
    }).catch((err) => { if (active) onError(err.message); });
    return () => { active = false; };
  }, [marketGroup, options, onError]);

  const legacyNames = marketGroup === options?.defaults.market_group
    ? options.market_names : (legacyMarkets.group === marketGroup ? legacyMarkets.names : []);
  const marketNames = options?.market_names_by_group?.[marketGroup] ?? legacyNames;
  const marketName = choose(marketNames, desired.market_name);
  const buildingTypes = options?.building_type_labels_by_market?.[marketGroup]?.[marketName]
    ?? options?.building_type_labels ?? [];
  const buildingType = choose(buildingTypes, desired.building_type_label);
  const businessTypes = options?.business_types_by_market_building?.[marketGroup]?.[marketName]?.[buildingType]
    ?? options?.business_types ?? [];
  const businessType = choose(businessTypes, desired.business_type);

  function select(field: keyof Selection, value: string) {
    setRequested({
      market_group: marketGroup, market_name: marketName, building_type_label: buildingType,
      business_type: businessType, [field]: value,
    });
  }

  return { options, marketGroup, marketNames, marketName, buildingTypes, buildingType, businessTypes, businessType, select };
}
