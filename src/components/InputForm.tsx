"use client";

import { useState, useEffect } from "react";
import Cookies from "js-cookie";
import Results from "./Results";

/**
 * A form for inputting pension planning data.
 *
 * This component renders a form with various input fields for pension planning,
 * including current age, retirement age, current pension pot, contributions,
 * expected return, and a list of pensions. It also renders the `Results`
 * component, passing the input data to it.
 *
 * @returns {JSX.Element} The rendered form and results.
 */
export default function InputForm() {
    /**
     * The user's current age.
     */
    const [currentAge, setCurrentAge] = useState(30);
    /**
     * The user's desired retirement age.
     */
    const [retirementAge, setRetirementAge] = useState(65);
    /**
     * The user's estimated life expectancy.
     */
    const [lifeExpectancy, setLifeExpectancy] = useState(90);
    /**
     * The user's current pension pot value.
     */
    const [currentPot, setCurrentPot] = useState(50000);
    /**
     * The user's monthly contribution to their pension.
     */
    const [monthlyContribution, setMonthlyContribution] = useState(500);
    /**
     * The employer's monthly contribution to the user's pension.
     */
    const [employerContribution, setEmployerContribution] = useState(250);
    /**
     * The expected annual return on the pension pot.
     */
    const [expectedReturn, setExpectedReturn] = useState(5);
    /**
     * An array of pension objects, each with a name, amount, start age, and inflation link status.
     */
    const [pensions, setPensions] = useState([
        { name: "State Pension", amount: 11500, startAge: 67, isInflationLinked: true },
    ]);

    const [lumpSumEnabled, setLumpSumEnabled] = useState(false);
    const [lumpSumType, setLumpSumType] = useState<'percentage' | 'fixed'>('percentage');
    const [lumpSumPct, setLumpSumPct] = useState(25);
    const [lumpSumAmount, setLumpSumAmount] = useState(25000);

    // Cash Reserve state
    const [cashReserveStartBalance, setCashReserveStartBalance] = useState(0);
    const [cashReserveGrowthRate, setCashReserveGrowthRate] = useState(2);
    const [cashReserveEvents, setCashReserveEvents] = useState<Array<{description: string; amount: number; age: number; type: 'deposit' | 'expenditure'}>>([
    ]);
    const [cashReserveSupplementYears, setCashReserveSupplementYears] = useState(0);

    useEffect(() => {
        const savedData = Cookies.get("pensionPlannerData");
        if (savedData) {
            try {
                const parsed = JSON.parse(savedData);
                const { currentAge, retirementAge, lifeExpectancy: savedLifeExpectancy, currentPot, monthlyContribution, employerContribution, expectedReturn, pensions, lumpSumEnabled, lumpSumType, lumpSumPct, lumpSumAmount } = parsed;
                setCurrentAge(Number(currentAge ?? 30));
                setRetirementAge(Number(retirementAge ?? 65));
                setLifeExpectancy(Number(savedLifeExpectancy ?? 90));
                setCurrentPot(Number(currentPot ?? 50000));
                setMonthlyContribution(Number(monthlyContribution ?? 500));
                setEmployerContribution(Number(employerContribution ?? 250));
                setExpectedReturn(Number(expectedReturn ?? 5));
                setLumpSumEnabled(lumpSumEnabled ?? false);
                setLumpSumType(lumpSumType ?? 'percentage');
                setLumpSumPct(Number(lumpSumPct ?? 25));
                setLumpSumAmount(Number(lumpSumAmount ?? 25000));

                // Cash reserve
                setCashReserveStartBalance(Number(parsed.cashReserveStartBalance ?? 0));
                setCashReserveGrowthRate(Number(parsed.cashReserveGrowthRate ?? 2));
                if (Array.isArray(parsed.cashReserveEvents)) {
                    setCashReserveEvents(parsed.cashReserveEvents.map((ev: any) => ({
                        ...ev,
                        amount: Number(ev.amount ?? 0),
                        age: Number(ev.age ?? 0),
                    })));
                }
                setCashReserveSupplementYears(Number(parsed.cashReserveSupplementYears ?? 0));
                
                // Ensure loaded pensions have isInflationLinked field, defaulting to true
                if (Array.isArray(pensions)) {
                    setPensions(pensions.map(p => ({
                        ...p,
                        isInflationLinked: p.isInflationLinked ?? true
                    })));
                }
            } catch (e) {
                console.error("Failed to parse saved pension planner data", e);
            }
        }
    }, []);

    useEffect(() => {
        const dataToSave = {
            currentAge,
            retirementAge,
            lifeExpectancy,
            currentPot,
            monthlyContribution,
            employerContribution,
            expectedReturn,
            pensions,
            lumpSumEnabled,
            lumpSumType,
            lumpSumPct,
            lumpSumAmount,
            cashReserveStartBalance,
            cashReserveGrowthRate,
            cashReserveEvents,
            cashReserveSupplementYears,
        };
        Cookies.set("pensionPlannerData", JSON.stringify(dataToSave), { expires: 365 });
    }, [currentAge, retirementAge, lifeExpectancy, currentPot, monthlyContribution, employerContribution, expectedReturn, pensions, lumpSumEnabled, lumpSumType, lumpSumPct, lumpSumAmount, cashReserveStartBalance, cashReserveGrowthRate, cashReserveEvents, cashReserveSupplementYears]);

    /**
     * A higher-order function that returns a change event handler for a number input.
     *
     * @param setter - The state setter function to call with the new number value.
     * @returns A function that handles the change event of a number input.
     */
    const handleNumberInput = (setter: (value: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        if (value === "" || value === "-") {
            setter(0);
        } else {
            const numValue = Number(value);
            if (!isNaN(numValue)) {
                setter(numValue);
            }
        }
    };

    /**
     * Handles changes to a pension in the pensions array.
     */
    const handlePensionChange = (index: number, field: string, value: string | number | boolean) => {
        const newPensions = [...pensions];
        if (typeof value === 'string' && field !== 'name') {
            if (value === "" || value === "-") {
                newPensions[index] = { ...newPensions[index], [field]: 0 };
            } else {
                const numValue = Number(value);
                if (!isNaN(numValue)) {
                    newPensions[index] = { ...newPensions[index], [field]: numValue };
                }
            }
        } else {
            newPensions[index] = { ...newPensions[index], [field]: value };
        }
        setPensions(newPensions);
    };

    /**
     * Adds a new pension to the pensions array.
     */
    const addPension = () => {
        setPensions([...pensions, { name: "Private Pension", amount: 5000, startAge: 65, isInflationLinked: true }]);
    };

    /**
     * Removes a pension from the pensions array.
     */
    const removePension = (index: number) => {
        const newPensions = [...pensions];
        newPensions.splice(index, 1);
        setPensions(newPensions);
    };

    /**
     * Resets all form values to their default states and deletes the saved cookie.
     */
    const resetForm = () => {
        Cookies.remove("pensionPlannerData");
        setCurrentAge(30);
        setRetirementAge(65);
        setLifeExpectancy(90);
        setCurrentPot(50000);
        setMonthlyContribution(500);
        setEmployerContribution(250);
        setExpectedReturn(5);
        setPensions([{ name: "State Pension", amount: 11500, startAge: 67, isInflationLinked: true }]);
        setLumpSumEnabled(false);
        setLumpSumType('percentage');
        setLumpSumPct(25);
        setLumpSumAmount(25000);
        setCashReserveStartBalance(0);
        setCashReserveGrowthRate(2);
        setCashReserveEvents([]);
        setCashReserveSupplementYears(0);
    };

    return (
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Input Form Section (Left Column) */}
            <div className="lg:col-span-5 bg-brand-surface rounded-2xl border border-brand-border p-6 space-y-6 shadow-xl transition-all duration-300 hover:border-brand-primary/10">
                <div className="flex justify-between items-center pb-2 border-b border-brand-border">
                    <h2 className="text-xl font-black text-slate-100 flex items-center gap-2">
                        <svg className="w-5 h-5 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                        </svg>
                        Your Details
                    </h2>
                    <button
                        type="button"
                        onClick={resetForm}
                        className="text-xs text-brand-muted hover:text-brand-accent font-semibold transition-colors flex items-center gap-1"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.253 8H18"></path>
                        </svg>
                        Reset Form
                    </button>
                </div>

                <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                        {/* Current Age */}
                        <div className="space-y-1.5">
                            <label htmlFor="currentAgeInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                Current Age
                            </label>
                            <input
                                id="currentAgeInput"
                                type="number"
                                value={currentAge ?? ""}
                                onChange={handleNumberInput(setCurrentAge)}
                                className="w-full px-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                min="18"
                                max="100"
                            />
                            <p className="text-[11px] text-brand-muted">{currentAge} years old</p>
                        </div>

                        {/* Retirement Age */}
                        <div className="space-y-1.5">
                            <label htmlFor="retirementAgeInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                Retirement Age
                            </label>
                            <input
                                id="retirementAgeInput"
                                type="number"
                                value={retirementAge ?? ""}
                                onChange={handleNumberInput(setRetirementAge)}
                                className="w-full px-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                min="50"
                                max="100"
                            />
                            <p className="text-[11px] text-brand-muted">{retirementAge} years old</p>
                        </div>

                        {/* Life Expectancy */}
                        <div className="space-y-1.5">
                            <label htmlFor="lifeExpectancyInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                Life Expectancy
                            </label>
                            <input
                                id="lifeExpectancyInput"
                                type="number"
                                value={lifeExpectancy ?? ""}
                                onChange={handleNumberInput(setLifeExpectancy)}
                                className="w-full px-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                min="60"
                                max="120"
                            />
                            <p className="text-[11px] text-brand-muted">{lifeExpectancy} years old</p>
                        </div>

                        {/* Current Pot */}
                        <div className="space-y-1.5">
                            <label htmlFor="currentPotInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                Current Pension Pot
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-brand-muted text-xs font-semibold">£</span>
                                <input
                                    id="currentPotInput"
                                    type="number"
                                    value={currentPot ?? ""}
                                    onChange={handleNumberInput(setCurrentPot)}
                                    className="w-full pl-7 pr-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                    min="0"
                                    step="1000"
                                />
                            </div>
                            <p className="text-[11px] text-brand-muted">£{currentPot.toLocaleString()}</p>
                        </div>

                        {/* Monthly Contribution */}
                        <div className="space-y-1.5">
                            <label htmlFor="monthlyContributionInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                Your Monthly Contribution
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-brand-muted text-xs font-semibold">£</span>
                                <input
                                    id="monthlyContributionInput"
                                    type="number"
                                    value={monthlyContribution ?? ""}
                                    onChange={handleNumberInput(setMonthlyContribution)}
                                    className="w-full pl-7 pr-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                    min="0"
                                    step="50"
                                />
                            </div>
                            <p className="text-[11px] text-brand-muted">£{monthlyContribution.toLocaleString()}/mo</p>
                        </div>

                        {/* Employer Contribution */}
                        <div className="space-y-1.5">
                            <label htmlFor="employerContributionInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                Employer Contribution
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-2.5 text-brand-muted text-xs font-semibold">£</span>
                                <input
                                    id="employerContributionInput"
                                    type="number"
                                    value={employerContribution ?? ""}
                                    onChange={handleNumberInput(setEmployerContribution)}
                                    className="w-full pl-7 pr-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                    min="0"
                                    step="50"
                                />
                            </div>
                            <p className="text-[11px] text-brand-muted">£{employerContribution.toLocaleString()}/mo</p>
                        </div>

                        {/* Expected Return — full width because of preset buttons */}
                        <div className="space-y-1.5 sm:col-span-2">
                            <label htmlFor="expectedReturnInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                Expected Return (Pre-Retirement)
                            </label>
                            <div className="flex gap-3 items-center">
                                <div className="relative flex-1">
                                    <input
                                        id="expectedReturnInput"
                                        type="number"
                                        value={expectedReturn ?? ""}
                                        onChange={handleNumberInput(setExpectedReturn)}
                                        className="w-full pr-7 pl-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                        min="0"
                                        max="20"
                                        step="0.5"
                                    />
                                    <span className="absolute right-3 top-2.5 text-brand-muted text-xs font-semibold">%</span>
                                </div>
                                <div className="flex gap-1.5 shrink-0">
                                    {[
                                        { label: "Cons (3%)", val: 3 },
                                        { label: "Bal (5%)", val: 5 },
                                        { label: "Aggr (7%)", val: 7 }
                                    ].map((preset) => (
                                        <button
                                            key={preset.val}
                                            type="button"
                                            onClick={() => setExpectedReturn(preset.val)}
                                            className={`px-2 py-1.5 text-[10px] font-semibold rounded border transition-all ${
                                                expectedReturn === preset.val
                                                    ? "bg-brand-primary border-brand-primary text-black shadow-sm"
                                                    : "bg-brand-bg border-brand-border text-brand-muted hover:bg-brand-surface-hover hover:text-slate-100"
                                            }`}
                                        >
                                            {preset.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Additional Pensions Section */}
                    <div className="pt-4 border-t border-brand-border space-y-3">
                        <div className="flex justify-between items-center">
                            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                                <svg className="w-4 h-4 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                                </svg>
                                Additional Pensions
                            </h3>
                            <button
                                type="button"
                                onClick={addPension}
                                className="text-xs text-brand-primary hover:opacity-85 font-bold transition-all flex items-center gap-1 hover:underline"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
                                </svg>
                                Add Pension
                            </button>
                        </div>

                        {pensions.length > 0 ? (
                            <div className="space-y-3">
                                {/* Header Row */}
                                <div className="grid grid-cols-[1.8fr_1fr_0.9fr_1fr_auto] gap-2 px-1 text-[10px] font-bold text-brand-muted uppercase tracking-wider hidden sm:grid">
                                    <div>Name</div>
                                    <div>Amount (p.a.)</div>
                                    <div>Starts</div>
                                    <div className="text-center">Inflation?</div>
                                    <div></div>
                                </div>

                                {pensions.map((pension, index) => (
                                    <div
                                        key={index}
                                        className="grid grid-cols-1 sm:grid-cols-[1.8fr_1fr_0.9fr_1fr_auto] gap-2 items-center p-3 sm:p-0 bg-brand-bg sm:bg-transparent rounded-lg border border-brand-border sm:border-0"
                                    >
                                        {/* Pension Name */}
                                        <div className="space-y-1 sm:space-y-0">
                                            <span className="text-[10px] font-bold text-brand-muted block sm:hidden">Pension Name</span>
                                            <input
                                                type="text"
                                                value={pension.name}
                                                onChange={(e) => handlePensionChange(index, 'name', e.target.value)}
                                                className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary bg-brand-bg text-slate-100 hover:border-brand-primary/20 transition-colors"
                                                placeholder="State Pension"
                                            />
                                        </div>

                                        {/* Pension Amount */}
                                        <div className="space-y-1 sm:space-y-0">
                                            <span className="text-[10px] font-bold text-brand-muted block sm:hidden">Annual Amount (£)</span>
                                            <div className="relative">
                                                <span className="absolute left-2.5 top-1.5 text-brand-muted text-xs font-semibold">£</span>
                                                <input
                                                    type="number"
                                                    value={pension.amount ?? ""}
                                                    onChange={(e) => handlePensionChange(index, 'amount', e.target.value)}
                                                    className="w-full pl-5 pr-2 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary bg-brand-bg text-slate-100 hover:border-brand-primary/20 transition-colors"
                                                    placeholder="11500"
                                                />
                                            </div>
                                        </div>

                                        {/* Start Age */}
                                        <div className="space-y-1 sm:space-y-0">
                                            <span className="text-[10px] font-bold text-brand-muted block sm:hidden">Start Age</span>
                                            <input
                                                type="number"
                                                value={pension.startAge ?? ""}
                                                onChange={(e) => handlePensionChange(index, 'startAge', e.target.value)}
                                                className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary bg-brand-bg text-slate-100 hover:border-brand-primary/20 transition-colors"
                                                placeholder="67"
                                                min="18"
                                                max="100"
                                            />
                                        </div>

                                        {/* Inflation Link Toggle */}
                                        <div className="flex items-center sm:justify-center gap-2 sm:gap-0 pt-1 sm:pt-0">
                                            <span className="text-[10px] font-bold text-brand-muted block sm:hidden">Inflation-linked?</span>
                                            <input
                                                type="checkbox"
                                                checked={pension.isInflationLinked ?? true}
                                                onChange={(e) => handlePensionChange(index, 'isInflationLinked', e.target.checked)}
                                                className="h-3.5 w-3.5 rounded text-brand-primary accent-brand-primary focus:ring-brand-primary/20 border-brand-border bg-brand-bg"
                                            />
                                        </div>

                                        {/* Remove Button */}
                                        <div className="flex justify-end pt-2 sm:pt-0">
                                            <button
                                                type="button"
                                                onClick={() => removePension(index)}
                                                className="text-brand-muted hover:text-brand-accent p-1 transition-colors"
                                                title="Remove Pension"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-4 bg-brand-bg border border-dashed border-brand-border rounded-lg text-xs text-brand-muted">
                                No additional pensions configured. Click "Add Pension" to add state or private pensions.
                            </div>
                        )}
                    </div>

                    {/* Lump Sum at Retirement Section */}
                    <div className="pt-4 border-t border-brand-border space-y-3">
                        <div className="flex items-center gap-2">
                            <input
                                id="lumpSumToggle"
                                type="checkbox"
                                className="h-4 w-4 accent-brand-primary rounded cursor-pointer bg-brand-bg border-brand-border"
                                checked={lumpSumEnabled}
                                onChange={(e) => setLumpSumEnabled(e.target.checked)}
                            />
                            <label htmlFor="lumpSumToggle" className="text-xs sm:text-sm font-bold text-slate-100 flex items-center gap-1.5 cursor-pointer select-none hover:text-brand-primary transition-colors">
                                <svg className="w-4 h-4 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5a2 2 0 10-2 2h2zm0 0h4m-4 0h-4m0 0v13m0-13V6a2 2 0 112 2h-2zm0 0V5a2 2 0 10-2 2h2z"></path>
                                </svg>
                                Take Lump Sum at Retirement?
                            </label>
                        </div>

                        <div className={`transition-all duration-300 ease-in-out overflow-hidden ${
                            lumpSumEnabled ? 'max-h-96 opacity-100 bg-brand-bg p-4 rounded-xl border border-brand-border space-y-4' : 'max-h-0 opacity-0'
                        }`}>
                            <div className="space-y-2">
                                <span className="block text-2xs font-bold text-brand-muted uppercase tracking-wider">Lump Sum Calculation Type</span>
                                <div className="flex gap-4">
                                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-brand-primary transition-colors cursor-pointer">
                                        <input
                                            type="radio"
                                            name="lumpSumType"
                                            value="percentage"
                                            checked={lumpSumType === 'percentage'}
                                            onChange={() => setLumpSumType('percentage')}
                                            className="accent-brand-primary h-3.5 w-3.5 bg-brand-bg border-brand-border"
                                        />
                                        Percentage of Pot
                                    </label>
                                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-brand-primary transition-colors cursor-pointer">
                                        <input
                                            type="radio"
                                            name="lumpSumType"
                                            value="fixed"
                                            checked={lumpSumType === 'fixed'}
                                            onChange={() => setLumpSumType('fixed')}
                                            className="accent-brand-primary h-3.5 w-3.5 bg-brand-bg border-brand-border"
                                        />
                                        Fixed Cash Amount
                                    </label>
                                </div>
                            </div>

                            {lumpSumType === 'percentage' ? (
                                <div className="space-y-1.5">
                                    <div className="flex justify-between items-center text-xs">
                                        <label htmlFor="lumpSumPctSlider" className="font-semibold text-slate-300">
                                            Percentage: {lumpSumPct}%
                                        </label>
                                        <span className="text-[10px] text-brand-muted font-semibold">(25% is standard tax-free cash limit)</span>
                                    </div>
                                    <input
                                        id="lumpSumPctSlider"
                                        type="range"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={lumpSumPct}
                                        onChange={(e) => setLumpSumPct(Number(e.target.value))}
                                        className="w-full h-1.5 bg-brand-surface rounded-lg appearance-none cursor-pointer accent-brand-primary"
                                    />
                                </div>
                            ) : (
                                <div className="space-y-1.5">
                                    <label htmlFor="lumpSumAmountInput" className="block text-xs font-semibold text-slate-300">
                                        Cash Amount (£)
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-2 text-brand-muted text-xs font-medium">£</span>
                                        <input
                                            id="lumpSumAmountInput"
                                            type="number"
                                            value={lumpSumAmount ?? ""}
                                            onChange={handleNumberInput(setLumpSumAmount)}
                                            className="w-full pl-7 pr-3 py-1.5 text-xs border border-brand-border bg-brand-surface rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary font-medium text-slate-100"
                                            min="0"
                                            step="5000"
                                        />
                                    </div>
                                    <p className="text-[10px] text-brand-muted">Specify the nominal cash sum to take at retirement.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Cash Reserve / Savings Section */}
                    <div className="pt-4 border-t border-brand-border space-y-3">
                        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
                            <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"></path>
                            </svg>
                            Cash Reserve / Savings
                        </h3>
                        <p className="text-[11px] text-brand-muted leading-relaxed">
                            Track a separate cash pot alongside your pension. The lump sum (if enabled) flows into this reserve at retirement. You can add planned deposits and one-off expenditures.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Starting Balance */}
                            <div className="space-y-1.5">
                                <label htmlFor="cashReserveStartInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                    Starting Balance
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3 top-2.5 text-brand-muted text-xs font-semibold">£</span>
                                    <input
                                        id="cashReserveStartInput"
                                        type="number"
                                        value={cashReserveStartBalance ?? ""}
                                        onChange={handleNumberInput(setCashReserveStartBalance)}
                                        className="w-full pl-7 pr-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                        min="0"
                                        step="1000"
                                    />
                                </div>
                                <p className="text-[11px] text-brand-muted">Existing savings (excl. lump sum)</p>
                            </div>

                            {/* Cash Growth Rate */}
                            <div className="space-y-1.5">
                                <label htmlFor="cashGrowthInput" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                    Cash Growth Rate
                                </label>
                                <div className="relative">
                                    <input
                                        id="cashGrowthInput"
                                        type="number"
                                        value={cashReserveGrowthRate ?? ""}
                                        onChange={handleNumberInput(setCashReserveGrowthRate)}
                                        className="w-full pr-7 pl-3 py-2 text-sm border border-brand-border bg-brand-bg rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary hover:border-brand-primary/20 transition-all font-medium text-slate-100"
                                        min="0"
                                        max="10"
                                        step="0.1"
                                    />
                                    <span className="absolute right-3 top-2.5 text-brand-muted text-xs font-semibold">%</span>
                                </div>
                                <p className="text-[11px] text-brand-muted">{cashReserveGrowthRate}% p.a.</p>
                            </div>
                        </div>

                        {/* Supplement Drawdown */}
                        <div className="space-y-1.5">
                            <label htmlFor="cashSupplementSlider" className="block text-xs font-bold text-brand-muted uppercase tracking-wider">
                                Supplement Drawdown: {cashReserveSupplementYears === 0 ? 'Off' : `${cashReserveSupplementYears} years`}
                            </label>
                            <input
                                id="cashSupplementSlider"
                                type="range"
                                min="0"
                                max="30"
                                step="1"
                                value={cashReserveSupplementYears}
                                onChange={(e) => setCashReserveSupplementYears(Number(e.target.value))}
                                className="w-full h-1.5 bg-brand-bg border border-brand-border rounded-lg appearance-none cursor-pointer accent-amber-400"
                            />
                            <p className="text-[11px] text-brand-muted">
                                {cashReserveSupplementYears === 0
                                    ? 'Cash reserve will not supplement pension drawdown.'
                                    : `Spread reserve over ${cashReserveSupplementYears} years to reduce pension pot withdrawals.`}
                            </p>
                        </div>

                        {/* Planned Events */}
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-slate-100">Planned Deposits & Expenditures</span>
                                <button
                                    type="button"
                                    onClick={() => setCashReserveEvents([...cashReserveEvents, {description: '', amount: 0, age: retirementAge + 1, type: 'expenditure'}])}
                                    className="text-xs text-amber-400 hover:opacity-85 font-bold transition-all flex items-center gap-1 hover:underline"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
                                    </svg>
                                    Add Event
                                </button>
                            </div>

                            {cashReserveEvents.length > 0 ? (
                                <div className="space-y-2">
                                    {/* Header */}
                                    <div className="grid grid-cols-[1.5fr_0.8fr_0.6fr_0.8fr_auto] gap-2 px-1 text-[10px] font-bold text-brand-muted uppercase tracking-wider hidden sm:grid">
                                        <div>Description</div>
                                        <div>Amount</div>
                                        <div>Age</div>
                                        <div>Type</div>
                                        <div></div>
                                    </div>

                                    {cashReserveEvents.map((event, index) => (
                                        <div key={index} className="grid grid-cols-1 sm:grid-cols-[1.5fr_0.8fr_0.6fr_0.8fr_auto] gap-2 items-center p-3 sm:p-0 bg-brand-bg sm:bg-transparent rounded-lg border border-brand-border sm:border-0">
                                            <div className="space-y-1 sm:space-y-0">
                                                <span className="text-[10px] font-bold text-brand-muted block sm:hidden">Description</span>
                                                <input
                                                    type="text"
                                                    value={event.description}
                                                    onChange={(e) => {
                                                        const newEvents = [...cashReserveEvents];
                                                        newEvents[index] = {...newEvents[index], description: e.target.value};
                                                        setCashReserveEvents(newEvents);
                                                    }}
                                                    className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-primary bg-brand-bg text-slate-100"
                                                    placeholder="e.g. Kitchen renovation"
                                                />
                                            </div>
                                            <div className="space-y-1 sm:space-y-0">
                                                <span className="text-[10px] font-bold text-brand-muted block sm:hidden">Amount (£)</span>
                                                <div className="relative">
                                                    <span className="absolute left-2.5 top-1.5 text-brand-muted text-xs font-semibold">£</span>
                                                    <input
                                                        type="number"
                                                        value={event.amount ?? ""}
                                                        onChange={(e) => {
                                                            const newEvents = [...cashReserveEvents];
                                                            const val = Number(e.target.value);
                                                            newEvents[index] = {...newEvents[index], amount: isNaN(val) ? 0 : val};
                                                            setCashReserveEvents(newEvents);
                                                        }}
                                                        className="w-full pl-5 pr-2 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-primary bg-brand-bg text-slate-100"
                                                        min="0"
                                                        step="1000"
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-1 sm:space-y-0">
                                                <span className="text-[10px] font-bold text-brand-muted block sm:hidden">Age</span>
                                                <input
                                                    type="number"
                                                    value={event.age ?? ""}
                                                    onChange={(e) => {
                                                        const newEvents = [...cashReserveEvents];
                                                        const val = Number(e.target.value);
                                                        newEvents[index] = {...newEvents[index], age: isNaN(val) ? 0 : val};
                                                        setCashReserveEvents(newEvents);
                                                    }}
                                                    className="w-full px-2.5 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-primary bg-brand-bg text-slate-100"
                                                    min="18" max="120"
                                                />
                                            </div>
                                            <div className="space-y-1 sm:space-y-0">
                                                <span className="text-[10px] font-bold text-brand-muted block sm:hidden">Type</span>
                                                <select
                                                    value={event.type}
                                                    onChange={(e) => {
                                                        const newEvents = [...cashReserveEvents];
                                                        newEvents[index] = {...newEvents[index], type: e.target.value as 'deposit' | 'expenditure'};
                                                        setCashReserveEvents(newEvents);
                                                    }}
                                                    className="w-full px-2 py-1.5 text-xs border border-brand-border rounded-md focus:outline-none focus:ring-1 focus:ring-brand-primary bg-brand-bg text-slate-100"
                                                >
                                                    <option value="expenditure">Spend</option>
                                                    <option value="deposit">Deposit</option>
                                                </select>
                                            </div>
                                            <div className="flex justify-end pt-2 sm:pt-0">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const newEvents = [...cashReserveEvents];
                                                        newEvents.splice(index, 1);
                                                        setCashReserveEvents(newEvents);
                                                    }}
                                                    className="text-brand-muted hover:text-brand-accent p-1 transition-colors"
                                                    title="Remove Event"
                                                >
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-3 bg-brand-bg border border-dashed border-brand-border rounded-lg text-xs text-brand-muted">
                                    No planned events. Click "Add Event" to plan deposits or one-off expenditures.
                                </div>
                            )}
                        </div>
                    </div>
                </form>
            </div>

            {/* Results Section (Right Column) */}
            <div className="lg:col-span-7 space-y-6">
                <Results
                    currentAge={currentAge}
                    retirementAge={retirementAge}
                    currentPot={currentPot}
                    monthlyContribution={monthlyContribution}
                    employerContribution={employerContribution}
                    expectedReturn={expectedReturn}
                    pensions={pensions}
                    lumpSumType={lumpSumEnabled ? lumpSumType : undefined}
                    lumpSumPct={lumpSumPct}
                    lumpSumAmount={lumpSumAmount}
                    lifeExpectancy={lifeExpectancy}
                    cashReserveStartBalance={cashReserveStartBalance}
                    cashReserveGrowthRate={cashReserveGrowthRate}
                    cashReserveEvents={cashReserveEvents}
                    cashReserveSupplementYears={cashReserveSupplementYears}
                />
            </div>
        </div>
    );
}