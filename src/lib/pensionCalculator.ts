/**
 * Represents a single pension.
 */
interface Pension {
    /** The name of the pension. */
    name: string;
    /** The annual amount of the pension. */
    amount: number;
    /** The age at which the pension starts. */
    startAge: number;
    /** Whether the pension is inflation-linked. */
    isInflationLinked?: boolean;
}

/**
 * Represents a planned cash reserve event (deposit or expenditure).
 */
export interface CashReserveEvent {
    /** Description of the event, e.g. "Kitchen renovation". */
    description: string;
    /** The amount (positive value). */
    amount: number;
    /** The age at which this event occurs. */
    age: number;
    /** Whether this is a deposit into or expenditure from the reserve. */
    type: 'deposit' | 'expenditure';
}

/**
 * Represents the input for the pension calculation.
 */
interface PensionInput {
    /** The user's current age. */
    currentAge: number;
    /** The current value of the user's pension pot. */
    pensionPotValue: number;
    /** The desired retirement age. */
    retirementAge: number;
    /** The user's life expectancy. */
    lifeExpectancy: number;
    /** The desired annual spending in retirement. */
    annualRetirementSpending: number;
    /** The expected annual growth rate of the pension pot before retirement. */
    preRetirementGrowth: number; // percentage
    /** The expected annual growth rate of the pension pot after retirement. */
    postRetirementGrowth: number; // percentage
    /** The expected annual inflation rate. */
    inflationRate: number; // percentage
    /** An array of pension objects. */
    pensions: Pension[];
    /** The total annual income contributed to the pension before retirement. */
    annualPreRetirementIncome: number; // Now required
    /** The percentage of the annual income contributed to the pension. */
    contributionRate: number; // Now required
    /** Lump sum type to take at retirement ('percentage' or 'fixed'). */
    lumpSumType?: 'percentage' | 'fixed';
    /** Lump sum percentage (e.g. 25 for 25% tax-free). */
    lumpSumPct?: number;
    /** Fixed cash lump sum amount. */
    lumpSumAmount?: number;
    /** Spending profile type ('constant' | 'phased'). */
    spendingProfileType?: 'constant' | 'phased';
    /** Spending amount during early retirement phase. */
    earlyRetirementSpending?: number;
    /** Duration of the early retirement phase in years. */
    earlyRetirementDuration?: number;
    /** Spending amount during mid retirement phase. */
    midRetirementSpending?: number;
    /** Duration of the mid retirement phase in years. */
    midRetirementDuration?: number;
    /** Spending amount during late retirement phase. */
    lateRetirementSpending?: number;
    /** Enable dynamic withdrawals using Guyton–Klinger rules. */
    gkEnabled?: boolean;
    /** Optional Guyton–Klinger parameters. Percent values, e.g., 20 for 20%. */
    gk?: {
        /** Band width around the initial withdrawal rate. Default 20 (%). */
        bandWidthPct?: number;
        /** Spending adjustment step when a guardrail is breached. Default 10 (%). */
        adjustmentPct?: number;
        /** Skip inflation increases after a loss year. Default true. */
        skipInflationOnLoss?: boolean;
    };
    /** Starting balance of the cash reserve (existing savings). */
    cashReserveStartBalance?: number;
    /** Annual growth rate for the cash reserve (percentage). */
    cashReserveGrowthRate?: number;
    /** Planned deposits and expenditures for the cash reserve. */
    cashReserveEvents?: CashReserveEvent[];
    /** Number of years over which to spread remaining cash reserve to supplement drawdown. 0 = don't supplement. */
    cashReserveSupplementYears?: number;
}

/**
 * Represents a single data point in the pension projection.
 */
interface PensionDataPoint {
    /** The age at this data point. */
    age: number;
    /** The value of the pension pot at this data point (end of year). */
    potValue: number;
    /** Start-of-year pot value before cashflows for this age. */
    startOfYearPot?: number;
    /** Spending applied at start of the year (post-retirement). */
    spendingThisYear?: number;
    /** Total pension income received at start of the year. */
    pensionIncomeThisYear?: number;
    /** Withdrawal rate computed as spending / start-of-year pot. */
    withdrawalRate?: number;
    /** Lump sum cash taken at this age (at retirement). */
    lumpSumTaken?: number;
    /** True if the pot was fully depleted during this year (spending had to be capped). */
    potDepletedDuringYear?: boolean;
    /** End-of-year cash reserve balance. */
    cashReserveBalance?: number;
    /** Net cash reserve change this year (deposits minus expenditures, excluding supplement). */
    cashReserveChangeThisYear?: number;
    /** Amount taken from cash reserve to supplement drawdown this year. */
    cashReserveSupplementThisYear?: number;
}

/**
 * Calculates the pension projection based on the user's input.
 *
 * @param input - The user's pension planning data.
 * @returns An array of data points representing the pension projection over time.
 */
export function calculatePension(input: PensionInput): PensionDataPoint[] {
    let currentPotValue = input.pensionPotValue;
    // Inflate constant annual retirement spending pre-retirement (from currentAge to retirementAge)
    let currentAnnualSpending = input.annualRetirementSpending * Math.pow(1 + input.inflationRate / 100, input.retirementAge - input.currentAge);

    // Cash reserve setup
    let cashReserve = input.cashReserveStartBalance ?? 0;
    const cashGrowthRate = (input.cashReserveGrowthRate ?? 2) / 100;
    const cashEvents = input.cashReserveEvents ?? [];
    const supplementYears = input.cashReserveSupplementYears ?? 0;

    // Helper: process cash reserve events for a given age
    function processCashEvents(age: number): number {
        let netChange = 0;
        cashEvents.forEach(event => {
            if (event.age === age) {
                if (event.type === 'deposit') {
                    cashReserve += event.amount;
                    netChange += event.amount;
                } else {
                    const withdrawal = Math.min(event.amount, cashReserve);
                    cashReserve -= withdrawal;
                    netChange -= withdrawal;
                    const shortfall = event.amount - withdrawal;
                    if (shortfall > 0) {
                        currentPotValue -= shortfall;
                    }
                }
            }
        });
        return netChange;
    }

    // Process events at current age (before any projection)
    const initialCashChange = processCashEvents(input.currentAge);

    // Check if user starts already retired (currentAge === retirementAge)
    let lumpSumTaken = 0;
    if (input.currentAge === input.retirementAge) {
        if (input.lumpSumType === 'percentage' && input.lumpSumPct !== undefined) {
            lumpSumTaken = currentPotValue * (input.lumpSumPct / 100);
        } else if (input.lumpSumType === 'fixed' && input.lumpSumAmount !== undefined) {
            lumpSumTaken = input.lumpSumAmount;
        }
        lumpSumTaken = Math.min(lumpSumTaken, currentPotValue);
        currentPotValue -= lumpSumTaken;
        // Lump sum flows into cash reserve
        cashReserve += lumpSumTaken;
    }

    const data: PensionDataPoint[] = [{
        age: input.currentAge,
        potValue: currentPotValue,
        ...(lumpSumTaken > 0 ? { lumpSumTaken } : {}),
        cashReserveBalance: cashReserve,
        cashReserveChangeThisYear: initialCashChange + lumpSumTaken,
    }];

    // Pre-retirement phase (contributions then growth at end of year)
    for (let age = input.currentAge + 1; age <= input.retirementAge; age++) {
        // Add annual contributions
        currentPotValue += input.annualPreRetirementIncome * (input.contributionRate / 100);

        // Apply pre-retirement growth
        currentPotValue *= (1 + input.preRetirementGrowth / 100);

        // Cash reserve: apply growth and process events
        cashReserve *= (1 + cashGrowthRate);
        const cashChange = processCashEvents(age);

        if (age === input.retirementAge) {
            if (input.lumpSumType === 'percentage' && input.lumpSumPct !== undefined) {
                lumpSumTaken = currentPotValue * (input.lumpSumPct / 100);
            } else if (input.lumpSumType === 'fixed' && input.lumpSumAmount !== undefined) {
                lumpSumTaken = input.lumpSumAmount;
            }
            lumpSumTaken = Math.min(lumpSumTaken, currentPotValue);
            currentPotValue -= lumpSumTaken;
            // Lump sum flows into cash reserve
            cashReserve += lumpSumTaken;
            data.push({age, potValue: currentPotValue, lumpSumTaken, cashReserveBalance: cashReserve, cashReserveChangeThisYear: cashChange + lumpSumTaken});
        } else {
            data.push({age, potValue: currentPotValue, cashReserveBalance: cashReserve, cashReserveChangeThisYear: cashChange});
        }
    }

    // Capture pot at retirement to derive initial withdrawal rate (for GK rules)
    const potAtRetirement = data.find(d => d.age === input.retirementAge)?.potValue ?? currentPotValue;
    const gkEnabled = Boolean(input.gkEnabled);
    const gkBand = (input.gk?.bandWidthPct ?? 20) / 100; // ±20% around initial WR by default
    const gkAdjust = (input.gk?.adjustmentPct ?? 10) / 100; // 10% spending change by default
    const skipInflationOnLoss = input.gk?.skipInflationOnLoss ?? true;

    // Initial withdrawal rate based on the spending input and pot at retirement
    const initialWithdrawalRate = potAtRetirement > 0 ? (currentAnnualSpending / potAtRetirement) : 0;
    const upperGuardrail = initialWithdrawalRate * (1 + gkBand);
    const lowerGuardrail = initialWithdrawalRate * (1 - gkBand);

    // Post-retirement (burn-down) phase — start taking withdrawals from age (retirementAge + 1)
    let previousNominalReturn = input.postRetirementGrowth / 100; // use configured rate as nominal return

    // Track how many supplement years remain
    let supplementYearsRemaining = supplementYears;

    for (let age = input.retirementAge + 1; age <= input.lifeExpectancy; age++) {
        const startOfYearPot = currentPotValue;
        let spendingThisYear = 0;
        let currentWR = 0;

        if (input.spendingProfileType === 'phased') {
            // Phased spending: Early, Mid, and Late retirement spending levels
            const yearsRetired = age - input.retirementAge;
            const earlyDuration = input.earlyRetirementDuration ?? 10;
            const midDuration = input.midRetirementDuration ?? 10;
            const earlySpending = input.earlyRetirementSpending ?? 45000;
            const midSpending = input.midRetirementSpending ?? 35000;
            const lateSpending = input.lateRetirementSpending ?? 25000;

            let baseRealSpending = earlySpending;
            if (yearsRetired <= earlyDuration) {
                baseRealSpending = earlySpending;
            } else if (yearsRetired <= earlyDuration + midDuration) {
                baseRealSpending = midSpending;
            } else {
                baseRealSpending = lateSpending;
            }

            // Inflate spending from currentAge to age to keep constant purchasing power in today's terms
            spendingThisYear = baseRealSpending * Math.pow(1 + input.inflationRate / 100, age - input.currentAge);
            if (startOfYearPot > 0) {
                currentWR = spendingThisYear / startOfYearPot;
            }
        } else {
            // Constant spending profile (with optional Guyton–Klinger rules)
            // 1) Inflation rule: optionally skip inflation raise after a negative real return in prior year
            const priorRealReturn = previousNominalReturn - (input.inflationRate / 100);
            if (!(gkEnabled && skipInflationOnLoss && priorRealReturn < 0)) {
                currentAnnualSpending *= (1 + input.inflationRate / 100);
            }

            // 2) Guardrails: adjust spending if current withdrawal rate breaches bands
            if (gkEnabled && startOfYearPot > 0 && initialWithdrawalRate > 0) {
                currentWR = currentAnnualSpending / startOfYearPot;
                if (currentWR > upperGuardrail) {
                    // Capital preservation: cut spending by adjustment percentage
                    currentAnnualSpending *= (1 - gkAdjust);
                } else if (currentWR < lowerGuardrail) {
                    // Prosperity: raise spending by adjustment percentage
                    currentAnnualSpending *= (1 + gkAdjust);
                }
                // Record the post-adjustment withdrawal rate
                currentWR = currentAnnualSpending / startOfYearPot;
            } else if (startOfYearPot > 0) {
                currentWR = currentAnnualSpending / startOfYearPot;
            }

            spendingThisYear = currentAnnualSpending;
        }

        // Cash reserve: apply growth and process events for this year
        cashReserve *= (1 + cashGrowthRate);
        const cashChange = processCashEvents(age);

        // Cash reserve supplement: reduce pot drawdown by spreading reserve over remaining years
        let cashSupplementThisYear = 0;
        if (supplementYearsRemaining > 0 && cashReserve > 0) {
            cashSupplementThisYear = Math.min(cashReserve, spendingThisYear / supplementYearsRemaining > 0 ? cashReserve / supplementYearsRemaining : 0);
            // Don't supplement more than the actual spending
            cashSupplementThisYear = Math.min(cashSupplementThisYear, spendingThisYear);
            cashReserve -= cashSupplementThisYear;
            spendingThisYear -= cashSupplementThisYear;
            supplementYearsRemaining--;
        }

        // 3) Cap spending at available pot value — can't withdraw more than the pot holds
        const desiredSpending = spendingThisYear;
        spendingThisYear = Math.min(spendingThisYear, Math.max(0, currentPotValue));
        const potDepletedDuringYear = spendingThisYear < desiredSpending;
        currentPotValue -= spendingThisYear;

        // 4) Add pension income at start of year if applicable
        let pensionIncomeThisYear = 0;
        input.pensions.forEach(pension => {
            if (age >= pension.startAge) {
                const isLinked = pension.isInflationLinked ?? true;
                const actualAmount = isLinked
                    ? pension.amount * Math.pow(1 + input.inflationRate / 100, age - input.currentAge)
                    : pension.amount;
                currentPotValue += actualAmount;
                pensionIncomeThisYear += actualAmount;
            }
        });

        // 5) Apply growth to the remaining pot for the year
        currentPotValue *= (1 + input.postRetirementGrowth / 100);
        previousNominalReturn = input.postRetirementGrowth / 100; // fixed for now

        // Ensure pot value doesn't go below zero
        if (currentPotValue < 0) {
            currentPotValue = 0;
        }

        // Total spending from all sources this year (pot + cash reserve supplement)
        const totalSpendingThisYear = spendingThisYear + cashSupplementThisYear;

        data.push({
            age, potValue: currentPotValue, startOfYearPot,
            spendingThisYear: totalSpendingThisYear,
            pensionIncomeThisYear, withdrawalRate: currentWR, potDepletedDuringYear,
            cashReserveBalance: cashReserve,
            cashReserveChangeThisYear: cashChange,
            cashReserveSupplementThisYear: cashSupplementThisYear,
        });
    }

    return data;
}
