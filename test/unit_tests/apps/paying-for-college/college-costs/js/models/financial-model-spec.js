import { constantsModel } from '../../../../../../../cfgov/unprocessed/apps/paying-for-college/js/college-costs/models/constants-model.js';
import { financialModel } from '../../../../../../../cfgov/unprocessed/apps/paying-for-college/js/college-costs/models/financial-model.js';
import { stateModel } from '../../../../../../../cfgov/unprocessed/apps/paying-for-college/js/college-costs/models/state-model.js';

const setLoans = (dependency, progress, sub, unsub) => {
  Object.assign(stateModel.values, {
    programType: 'bachelors',
    programLevel: 'undergrad',
    programDependency: dependency,
    programProgress: progress,
  });
  Object.assign(financialModel.values, {
    fedLoan_directSub: sub,
    fedLoan_directUnsub: unsub,
  });
  return financialModel._enforceLimits();
};

describe('College costs: federal loan limits', () => {
  beforeEach(() => {
    Object.assign(constantsModel.values, {
      subCaps: { yearOne: 3500, yearTwo: 4500, yearThree: 5500 },
      totalCaps: { yearOne: 5500, yearTwo: 6500, yearThree: 7500 },
      totalIndepCaps: { yearOne: 9500, yearTwo: 10500, yearThree: 12500 },
      unsubsidizedCapGrad: 20500,
    });
  });

  it.each([
    ['dependent', 'n', 3500, 2000],
    ['dependent', '1', 4500, 2000],
    ['dependent', '2', 5500, 2000],
    ['independent', 'n', 3500, 6000],
    ['independent', '1', 4500, 6000],
    ['independent', '2', 5500, 7000],
  ])(
    'counts subsidized loans towards the %s limit (progress %s)',
    (dependency, progress, sub, unsub) => {
      const errors = setLoans(dependency, progress, sub, 99999);
      expect(financialModel.values.fedLoan_directSub).toBe(sub);
      expect(financialModel.values.fedLoan_directUnsub).toBe(unsub);
      expect(errors.fedLoan_directUnsub).toBe('max');
    },
  );

  it('allows the full limit as unsubsidized loans when none are subsidized', () => {
    setLoans('dependent', 'n', 0, 5500);
    expect(financialModel.values.fedLoan_directUnsub).toBe(5500);
  });

  it('uses the capped subsidized amount', () => {
    setLoans('dependent', 'n', 9999, 9999);
    expect(financialModel.values.fedLoan_directSub).toBe(3500);
    expect(financialModel.values.fedLoan_directUnsub).toBe(2000);
  });
});
