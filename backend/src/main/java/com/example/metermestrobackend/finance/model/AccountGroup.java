package com.example.metermestrobackend.finance.model;

/**
 * Tally-style primary account groups. Each group fixes the account's nature (which side of the
 * balance sheet or P&amp;L it lands on) and how its cash movements are classified in the cash-flow
 * statement.
 */
public enum AccountGroup {
    CAPITAL_ACCOUNT("Capital account", Nature.EQUITY, CashFlow.FINANCING),
    RESERVES_AND_SURPLUS("Reserves & surplus", Nature.EQUITY, CashFlow.FINANCING),
    LOANS_LIABILITY("Loans (liability)", Nature.LIABILITY, CashFlow.FINANCING),
    CURRENT_LIABILITIES("Current liabilities", Nature.LIABILITY, CashFlow.OPERATING),
    SUNDRY_CREDITORS("Sundry creditors", Nature.LIABILITY, CashFlow.OPERATING),
    DUTIES_AND_TAXES("Duties & taxes", Nature.LIABILITY, CashFlow.OPERATING),
    FIXED_ASSETS("Fixed assets", Nature.ASSET, CashFlow.INVESTING),
    INVESTMENTS("Investments", Nature.ASSET, CashFlow.INVESTING),
    CURRENT_ASSETS("Current assets", Nature.ASSET, CashFlow.OPERATING),
    SUNDRY_DEBTORS("Sundry debtors", Nature.ASSET, CashFlow.OPERATING),
    BANK_ACCOUNTS("Bank accounts", Nature.ASSET, CashFlow.CASH),
    CASH_IN_HAND("Cash in hand", Nature.ASSET, CashFlow.CASH),
    DIRECT_INCOME("Direct income", Nature.INCOME, CashFlow.OPERATING),
    INDIRECT_INCOME("Indirect income", Nature.INCOME, CashFlow.OPERATING),
    DIRECT_EXPENSES("Direct expenses", Nature.EXPENSE, CashFlow.OPERATING),
    INDIRECT_EXPENSES("Indirect expenses", Nature.EXPENSE, CashFlow.OPERATING);

    public enum Nature {
        ASSET, LIABILITY, EQUITY, INCOME, EXPENSE;

        /** Assets and expenses grow with debits; liabilities, equity and income with credits. */
        public boolean debitNormal() {
            return this == ASSET || this == EXPENSE;
        }
    }

    public enum CashFlow { OPERATING, INVESTING, FINANCING, CASH }

    private final String label;
    private final Nature nature;
    private final CashFlow cashFlow;

    AccountGroup(String label, Nature nature, CashFlow cashFlow) {
        this.label = label;
        this.nature = nature;
        this.cashFlow = cashFlow;
    }

    public String label() { return label; }
    public Nature nature() { return nature; }
    public CashFlow cashFlow() { return cashFlow; }
    public boolean isCash() { return cashFlow == CashFlow.CASH; }
}
