import { RiseFileRow, PayoutFileRow, ProcessedPayment, ProcessingStats, DiscrepancyData } from '../types';

export const processPaymentData = (
  riseData: any[],
  payoutData: any[]
): {
  processedPayments: ProcessedPayment[];
{{ ... }}
    discrepancies: DiscrepancyData;
  } => {
    // Normalize rise data
    const normalizedRiseData = riseData.map(row => ({
      riseId: row["RiseID (Don't remove)"]?.toString().trim().toLowerCase() || '',
      name: row.Name || '',
      email: row.Email?.toString().trim().toLowerCase() || '',
      paymentDescription: row['Payment Description'] || '',
      ...row
    }));

    // Filter and normalize payout data
    const filteredPayoutData = payoutData
      .filter(row => 
        row['Payment Method'] === 'riseworks' &&
        row['Internal Status'] !== 'Awaiting verification' &&
        row['Payment method ID'] &&
        !row['Payment method ID'].toString().toLowerCase().includes('n/a')
      )
      .map(row => ({
        ...row,
        paymentMethodId: row['Payment method ID']?.toString().trim().toLowerCase() || '',
        paymentMethodEmail: row['Payment method Email']?.toString().trim().toLowerCase() || '',
        // Capture for unique login counting
        customerEmail: row['Customer Email']?.toString().trim().toLowerCase() || '',
        login: row['Login']?.toString().trim() || '',
        disbursementAmount: parseFloat(row['Disbursement Amount']) || 0,
        plan: row.Plan || ''
      }));

    // Find duplicates in payout data BEFORE grouping
    const duplicates: PayoutFileRow[] = [];
    const seenEntries = new Map<string, PayoutFileRow[]>();
    
    filteredPayoutData.forEach(row => {
      const key = `${row.paymentMethodId}|${row.paymentMethodEmail}`;
      if (!seenEntries.has(key)) {
        seenEntries.set(key, []);
      }
      seenEntries.get(key)!.push(row);
    });

    // Identify duplicates
    seenEntries.forEach((entries, key) => {
      if (entries.length > 1) {
        duplicates.push(...entries);
      }
    });

    // Group payout data by payment method ID (sum amounts for duplicates)
    const groupedPayouts = new Map<string, {
      disbursementAmount: number;
      isStellarLite: boolean;
      plan: string;
      email: string;
      originalEntries: PayoutFileRow[];
    }>();

    filteredPayoutData.forEach(row => {
      const existing = groupedPayouts.get(row.paymentMethodId);
      const isStellarLite = row.plan.toLowerCase().includes('stellar lite');
      
      if (existing) {
        existing.disbursementAmount += row.disbursementAmount;
        existing.isStellarLite = existing.isStellarLite || isStellarLite;
        existing.originalEntries.push(row);
      } else {
        groupedPayouts.set(row.paymentMethodId, {
          disbursementAmount: row.disbursementAmount,
          isStellarLite,
          plan: row.plan,
          email: row.paymentMethodEmail,
          originalEntries: [row]
        });
      }
    });

    // Process payments and find discrepancies
    const processedPayments: ProcessedPayment[] = [];
    const missingEntries: PayoutFileRow[] = [];
    const riseIdMismatches: any[] = [];

    // Create email to RiseID mapping for mismatch detection
    const emailToRiseIdMap = new Map<string, string>();
    normalizedRiseData.forEach(riseRow => {
      if (riseRow.email) {
        emailToRiseIdMap.set(riseRow.email, riseRow.riseId);
      }
    });

    // Process each payout entry
    filteredPayoutData.forEach(payoutRow => {
      const riseMatch = normalizedRiseData.find(riseRow => 
        riseRow.riseId === payoutRow.paymentMethodId
      );
      
      if (riseMatch) {
        // Perfect match found - add to processed payments
        const payoutInfo = groupedPayouts.get(payoutRow.paymentMethodId);
        if (payoutInfo && !processedPayments.some(p => p.riseId === riseMatch.riseId)) {
          processedPayments.push({
            riseId: riseMatch.riseId,
            name: riseMatch.name,
            email: riseMatch.email,
            paymentAmount: Math.round(payoutInfo.disbursementAmount * 100) / 100,
            paymentDescription: riseMatch.paymentDescription,
            plan: payoutInfo.plan,
            isStellarLite: payoutInfo.isStellarLite
          });
        }
      } else {
        // No RiseID match - check for email match (potential mismatch)
        const correctRiseId = emailToRiseIdMap.get(payoutRow.paymentMethodEmail);
        
        if (correctRiseId) {
          // Email matches but RiseID is different
          const correctRiseEntry = normalizedRiseData.find(r => r.riseId === correctRiseId);
          if (correctRiseEntry) {
            riseIdMismatches.push({
              ...payoutRow,
              correctRiseId: correctRiseId,
              payoutRiseId: payoutRow.paymentMethodId,
              correctName: correctRiseEntry.name,
              correctPaymentDescription: correctRiseEntry.paymentDescription
            });

            // Also add the corrected entry to processed payments
            const payoutInfo = groupedPayouts.get(payoutRow.paymentMethodId);
            if (payoutInfo && !processedPayments.some(p => p.riseId === correctRiseId)) {
              processedPayments.push({
                riseId: correctRiseId,
                name: correctRiseEntry.name,
                email: correctRiseEntry.email,
                paymentAmount: Math.round(payoutRow.disbursementAmount * 100) / 100,
                paymentDescription: correctRiseEntry.paymentDescription,
                plan: payoutRow.plan,
                isStellarLite: payoutRow.plan.toLowerCase().includes('stellar lite')
              });
            }
          }
        } else {
          // No match at all - missing entry
          missingEntries.push(payoutRow);
        }
      }
    });

    // Remove duplicates from processed payments
    const uniqueProcessedPayments = processedPayments.filter((payment, index, self) =>
      index === self.findIndex(p => p.riseId === payment.riseId)
    );

    // Calculate stats
    const totalAmount = uniqueProcessedPayments.reduce((sum, p) => sum + p.paymentAmount, 0);
    const stellarLiteCount = uniqueProcessedPayments.filter(p => p.isStellarLite).length;
    const amounts = uniqueProcessedPayments.map(p => p.paymentAmount);

    // Compute unique login count from payout file for emails present in final output
    const finalEmails = new Set(uniqueProcessedPayments.map(p => p.email?.toLowerCase() || ''));
    const uniqueLogins = new Set<string>();
    filteredPayoutData.forEach(row => {
      const email = (row.customerEmail || row.paymentMethodEmail || '').toLowerCase();
      if (email && finalEmails.has(email) && row.login) {
        uniqueLogins.add(row.login);
      }
    });

    const stats: ProcessingStats = {
      totalCount: uniqueProcessedPayments.length,
      stellarLiteCount,
      totalAmount,
      avgPayment: amounts.length > 0 ? totalAmount / amounts.length : 0,
      minPayment: amounts.length > 0 ? Math.min(...amounts) : 0,
      maxPayment: amounts.length > 0 ? Math.max(...amounts) : 0,
      uniqueLoginCount: uniqueLogins.size
    };

    return {
      processedPayments: uniqueProcessedPayments.sort((a, b) => b.paymentAmount - a.paymentAmount),
      stats,
      discrepancies: {
        missingEntries,
        riseIdMismatches,
        duplicates
      }
    };
  };