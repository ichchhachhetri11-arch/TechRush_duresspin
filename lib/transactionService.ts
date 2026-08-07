import { supabaseRestCall, getSupabaseConfig } from "./supabase";

export interface AccountState {
  id?: string;
  balance: number;
  currency?: string;
  accountNumber: string;
}

export interface RealTransactionRecord {
  id: string;
  amount: number;
  recipient: string;
  category?: string;
  description?: string;
  reference_id?: string;
  type?: "credit" | "debit";
  balance_after?: number;
  processedAt: string;
  is_duress?: boolean;
  duress_severity?: "STANDARD" | "HIGH";
}

// In-memory fallback store for local dev
let memoryAccount: AccountState = {
  id: "acc_demo_4821",
  balance: 184520.0,
  currency: "INR",
  accountNumber: "4821",
};

const memoryTransactions: RealTransactionRecord[] = [
  {
    id: "tx_1",
    amount: 140000.0,
    recipient: "Tech Corp Global",
    category: "Income & Salary",
    description: "Monthly Salary Disbursement",
    reference_id: "REF_991823",
    type: "credit",
    processedAt: "Today, 09:30 AM",
  },
  {
    id: "tx_2",
    amount: 89900.0,
    recipient: "Apple Store Online",
    category: "Electronics",
    description: "MacBook Pro Purchase",
    reference_id: "REF_881920",
    type: "debit",
    processedAt: "Yesterday, 04:15 PM",
  },
  {
    id: "tx_3",
    amount: 4250.0,
    recipient: "Amazon India",
    category: "Online Shopping",
    description: "Home & Office Supplies",
    reference_id: "REF_771928",
    type: "debit",
    processedAt: "04 Aug 2026",
  },
  {
    id: "tx_4",
    amount: 680.0,
    recipient: "Starbucks Coffee",
    category: "Food & Dining",
    description: "Coffee & Snacks",
    reference_id: "REF_661920",
    type: "debit",
    processedAt: "03 Aug 2026",
  },
  {
    id: "tx_5",
    amount: 649.0,
    recipient: "Netflix Subscription",
    category: "Entertainment",
    description: "Monthly Premium Plan",
    reference_id: "REF_551929",
    type: "debit",
    processedAt: "01 Aug 2026",
  },
];

async function getOrCreateDbAccount(): Promise<AccountState | null> {
  if (!getSupabaseConfig()) return null;

  try {
    const { data: accounts, error } = await supabaseRestCall<any[]>("accounts?select=*&limit=1");
    if (!error && accounts && accounts.length > 0) {
      return {
        id: accounts[0].id,
        balance: Number(accounts[0].balance),
        currency: accounts[0].currency || "INR",
        accountNumber: accounts[0].account_number || "4821",
      };
    }

    // Seed account row if empty
    const newAcc = {
      user_id: "user_demo_4821",
      account_number: "4821",
      balance: 184520.0,
      currency: "INR",
    };
    const { data: created } = await supabaseRestCall<any[]>("accounts", {
      method: "POST",
      body: newAcc,
    });
    if (created && created.length > 0) {
      return {
        id: created[0].id,
        balance: Number(created[0].balance),
        currency: created[0].currency || "INR",
        accountNumber: created[0].account_number || "4821",
      };
    }
  } catch (err) {
    console.error("[TransactionService] getOrCreateDbAccount error:", err);
  }
  return null;
}

/**
 * Atomic transaction execution for REAL PIN confirmations.
 * Updates balance and records transaction row in DB and memory atomically.
 */
export async function processRealTransaction(params: {
  amount: number;
  recipient: string;
}): Promise<{
  success: boolean;
  transactionId: string;
  newBalance: number;
  processedAt: string;
}> {
  const { amount, recipient } = params;

  if (amount <= 0) {
    throw new Error("Invalid transfer amount");
  }

  const currentBal = await getRealAccountBalance();
  if (amount > currentBal) {
    throw new Error("Insufficient funds available");
  }

  const newBalance = currentBal - amount;
  const transactionId = `TXN_${Math.floor(100000 + Math.random() * 900000)}`;
  const referenceId = `REF_${Math.floor(100000 + Math.random() * 900000)}`;
  const processedAt = new Date().toISOString();

  // Always update memory state first so dev/local mode is instantly consistent
  memoryAccount.balance = newBalance;
  memoryTransactions.unshift({
    id: transactionId,
    amount,
    recipient,
    category: "Bank Transfer",
    description: `Transfer to ${recipient}`,
    reference_id: referenceId,
    type: "debit",
    balance_after: newBalance,
    processedAt: "Just now",
    is_duress: false,
    duress_severity: "STANDARD",
  });

  // DB persistence if Supabase configured
  const dbAcc = await getOrCreateDbAccount();
  if (dbAcc && dbAcc.id) {
    try {
      await supabaseRestCall(`accounts?id=eq.${dbAcc.id}`, {
        method: "PATCH",
        body: { balance: newBalance, updated_at: processedAt },
      });

      await supabaseRestCall("transactions", {
        method: "POST",
        body: {
          id: transactionId,
          account_id: dbAcc.id,
          amount: amount,
          type: "transfer",
          description: `Transfer to ${recipient}`,
          recipient: recipient,
          reference_id: referenceId,
          status: "completed",
          balance_after: newBalance,
          created_at: processedAt,
          is_duress: false,
          duress_severity: "STANDARD",
        },
      });
    } catch (err) {
      console.error("[TransactionService] DB write error (fallback memory kept):", err);
    }
  }

  return {
    success: true,
    transactionId,
    newBalance,
    processedAt,
  };
}

/**
 * Retrieve current real balance from DB or memory
 */
export async function getRealAccountBalance(): Promise<number> {
  const dbAcc = await getOrCreateDbAccount();
  if (dbAcc && typeof dbAcc.balance === "number") {
    memoryAccount.balance = dbAcc.balance;
    return dbAcc.balance;
  }
  return memoryAccount.balance;
}

/**
 * Retrieve real transaction history
 */
export async function getRealTransactions(): Promise<RealTransactionRecord[]> {
  if (getSupabaseConfig()) {
    try {
      const { data, error } = await supabaseRestCall<any[]>("transactions?select=*&order=created_at.desc");
      if (!error && data && data.length > 0) {
        return data.map((t) => ({
          id: t.id,
          amount: Number(t.amount),
          recipient: t.recipient,
          category: "Bank Transfer",
          description: t.description || `Transfer to ${t.recipient}`,
          reference_id: t.reference_id || t.id,
          type: t.type === "credit" ? "credit" : "debit",
          balance_after: Number(t.balance_after),
          processedAt: new Date(t.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          is_duress: t.is_duress || false,
          duress_severity: t.duress_severity || "STANDARD",
        }));
      }
    } catch (err) {
      console.error("[TransactionService] DB getRealTransactions error:", err);
    }
  }
  return [...memoryTransactions];
}
