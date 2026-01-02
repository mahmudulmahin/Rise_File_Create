import React, { useState, useRef } from 'react';
import { Download, Copy, CheckCircle, Eye, EyeOff, AlertTriangle, Users, DollarSign, Star } from 'lucide-react';
import { ProcessedPayment, ProcessingStats, DiscrepancyData } from '../types';
import { downloadCSV, copyToClipboard } from '../utils/csvUtils';
import { getDynamicFilename } from '../utils/dateUtils';
import { StatsCard } from './StatsCard';

interface ProcessingResultsProps {
  payments: ProcessedPayment[];
  stats: ProcessingStats;
  discrepancies: DiscrepancyData;
  onClose: () => void;
}

export const ProcessingResults: React.FC<ProcessingResultsProps> = ({
  payments,
  stats,
  discrepancies,
  onClose
}) => {
  const [showPreview, setShowPreview] = useState(true);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'discrepancies'>('overview');

  

  const summaryText = `${stats.totalCount} RW Payout (${(stats.uniqueLoginCount ?? 0)} Unique Logins)\nTotal Amount: $${stats.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\nKindly check`;

  const handleCopySummary = async () => {
    const success = await copyToClipboard(summaryText);
    if (success) {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    }
  };

  const handleDownload = () => {
    const csvData = payments.map(p => ({
      'RiseID (Don\'t remove)': p.riseId.toUpperCase(),
      'Name': p.name,
      'Email': p.email,
      'Payment Amount (USD)': p.paymentAmount,
      'Payment Description': p.paymentDescription
    }));
    
    downloadCSV(csvData, getDynamicFilename());
  };

  const totalDiscrepancies = discrepancies.missingEntries.length + 
                            discrepancies.duplicates.length + 
                            discrepancies.riseIdMismatches.length;

  const tabs = [
    { id: 'overview', label: 'Overview', count: stats.totalCount },
    { id: 'discrepancies', label: 'Discrepancies', count: totalDiscrepancies }
  ];

  // KPI stats for discrepancies
  const dupCount = discrepancies.duplicates.length;
  const dupAmount = discrepancies.duplicates.reduce((sum, r: any) => sum + (r.disbursementAmount || 0), 0);
  const misCount = discrepancies.riseIdMismatches.length;
  const misAmount = discrepancies.riseIdMismatches.reduce((sum, r: any) => sum + (r.disbursementAmount || 0), 0);
  const missCount = discrepancies.missingEntries.length;
  const missAmount = discrepancies.missingEntries.reduce((sum, r: any) => sum + (r.disbursementAmount || 0), 0);

  // Refs for scrolling to sections
  const dupRef = useRef<HTMLDivElement>(null);
  const misRef = useRef<HTMLDivElement>(null);
  const missRef = useRef<HTMLDivElement>(null);
  const scrollTo = (ref: React.RefObject<HTMLDivElement>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-50 to-emerald-50 dark:from-gray-800 dark:to-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Processing Complete!
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Successfully processed {stats.totalCount} payments
                {totalDiscrepancies > 0 && (
                  <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                    {totalDiscrepancies} discrepancies found
                  </span>
                )}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 bg-gray-50 dark:bg-gray-900/50">
          <nav className="flex space-x-8" aria-label="Tabs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`
                  py-4 px-1 border-b-2 font-medium text-sm transition-colors relative
                  ${activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }
                `}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className={`
                    ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                    ${activeTab === tab.id
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
                      : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                    }
                  `}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatsCard
                  title="Total Payments"
                  value={stats.totalCount.toLocaleString()}
                  icon={Users}
                  color="blue"
                />
                <StatsCard
                  title="Total Amount"
                  value={`$${stats.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                  icon={DollarSign}
                  color="emerald"
                />
                <StatsCard
                  title="Stellar Lite"
                  value={stats.stellarLiteCount.toLocaleString()}
                  icon={Star}
                  color="amber"
                  subtitle={`${((stats.stellarLiteCount / stats.totalCount) * 100).toFixed(1)}% of total`}
                />
                <StatsCard
                  title="Average Payment"
                  value={`$${stats.avgPayment.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                  icon={DollarSign}
                  color="purple"
                  subtitle={`Range: $${stats.minPayment.toFixed(2)} - $${stats.maxPayment.toFixed(2)}`}
                />
              </div>

              {/* Summary Message */}
              <div className="bg-gradient-to-r from-blue-50 to-emerald-50 dark:from-gray-800 dark:to-gray-700 rounded-xl p-6 border border-blue-200 dark:border-gray-600">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3 flex items-center">
                      <Copy className="w-5 h-5 mr-2 text-blue-500" />
                      Summary Message
                    </h3>
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 font-mono text-sm border">
                      <pre className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                        {summaryText}
                      </pre>
                    </div>
                  </div>
                  <button
                    onClick={handleCopySummary}
                    className={`
                      ml-4 px-4 py-2 rounded-lg font-medium transition-all duration-200
                      ${copiedSummary
                        ? 'bg-emerald-500 text-white'
                        : 'bg-blue-500 hover:bg-blue-600 text-white hover:scale-105'
                      }
                    `}
                  >
                    {copiedSummary ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Data Preview */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    Payment Preview
                  </h3>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={handleDownload}
                      className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-all duration-200 hover:scale-105 shadow-lg"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download CSV</span>
                    </button>
                    <button
                      onClick={() => setShowPreview(!showPreview)}
                      className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 transition-colors"
                    >
                      {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      <span>{showPreview ? 'Hide' : 'Show'} Preview</span>
                    </button>
                  </div>
                </div>

                {showPreview && (
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                        <thead className="bg-gray-50 dark:bg-gray-900/50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Rise ID
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Name
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Email
                            </th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Amount
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                              Plan
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                          {payments.slice(0, 10).map((payment, index) => (
                            <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">
                                {payment.riseId.toUpperCase()}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                {payment.name}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                {payment.email}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium text-gray-900 dark:text-gray-100">
                                ${payment.paymentAmount.toFixed(2)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`
                                  inline-flex px-2 py-1 text-xs font-semibold rounded-full
                                  ${payment.isStellarLite
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                                    : 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300'
                                  }
                                `}>
                                  {payment.isStellarLite ? 'Stellar Lite' : 'Standard'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {payments.length > 10 && (
                      <div className="bg-gray-50 dark:bg-gray-900/50 px-6 py-3 text-sm text-gray-500 dark:text-gray-400">
                        Showing 10 of {payments.length} payments
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'discrepancies' && (
            <div className="space-y-6">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => scrollTo(dupRef)}
                  className="rounded-xl border p-5 text-left bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800 hover:shadow-md transition"
                >
                  <p className="text-sm font-medium text-orange-700 dark:text-orange-300">Duplicate Entries</p>
                  <p className="mt-2 text-2xl font-bold text-orange-800 dark:text-orange-200">{dupCount}</p>
                  <p className="text-sm text-orange-700 dark:text-orange-300">Amount: ${dupAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </button>
                <button
                  onClick={() => scrollTo(misRef)}
                  className="rounded-xl border p-5 text-left bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 hover:shadow-md transition"
                >
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-300">RiseID Mismatches</p>
                  <p className="mt-2 text-2xl font-bold text-amber-800 dark:text-amber-200">{misCount}</p>
                  <p className="text-sm text-amber-700 dark:text-amber-300">Amount: ${misAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </button>
                <button
                  onClick={() => scrollTo(missRef)}
                  className="rounded-xl border p-5 text-left bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 hover:shadow-md transition"
                >
                  <p className="text-sm font-medium text-red-700 dark:text-red-300">Missing Entries</p>
                  <p className="mt-2 text-2xl font-bold text-red-800 dark:text-red-200">{missCount}</p>
                  <p className="text-sm text-red-700 dark:text-red-300">Amount: ${missAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                </button>
              </div>
              {/* Duplicates */}
              {discrepancies.duplicates.length > 0 && (
                <div ref={dupRef} className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-6 border border-orange-200 dark:border-orange-800">
                  <div className="flex items-center mb-4">
                    <AlertTriangle className="w-5 h-5 text-orange-500 mr-2" />
                    <h3 className="text-lg font-semibold text-orange-800 dark:text-orange-300">
                      Duplicate Entries ({discrepancies.duplicates.length})
                    </h3>
                  </div>
                  <p className="text-orange-700 dark:text-orange-400 mb-4">
                    Multiple entries with same Payment Method ID and Email in payout file
                  </p>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-orange-200 dark:divide-orange-800">
                      <thead>
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-orange-600 dark:text-orange-400 uppercase">
                            Payment Method ID
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-orange-600 dark:text-orange-400 uppercase">
                            Email
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-orange-600 dark:text-orange-400 uppercase">
                            Amount
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-orange-600 dark:text-orange-400 uppercase">
                            Plan
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-orange-200 dark:divide-orange-800">
                        {discrepancies.duplicates.slice(0, 10).map((entry, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2 text-sm text-orange-800 dark:text-orange-300 font-mono">
                              {entry.paymentMethodId}
                            </td>
                            <td className="px-4 py-2 text-sm text-orange-800 dark:text-orange-300">
                              {entry.paymentMethodEmail}
                            </td>
                            <td className="px-4 py-2 text-sm text-orange-800 dark:text-orange-300 text-right">
                              ${entry.disbursementAmount?.toFixed(2) || '0.00'}
                            </td>
                            <td className="px-4 py-2 text-sm text-orange-800 dark:text-orange-300">
                              {entry.plan}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {discrepancies.duplicates.length > 10 && (
                      <p className="text-xs text-orange-600 dark:text-orange-400 mt-2">
                        And {discrepancies.duplicates.length - 10} more...
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* RiseID Mismatches */}
              {discrepancies.riseIdMismatches.length > 0 && (
                <div ref={misRef} className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-6 border border-amber-200 dark:border-amber-800">
                  <div className="flex items-center mb-4">
                    <AlertTriangle className="w-5 h-5 text-amber-500 mr-2" />
                    <h3 className="text-lg font-semibold text-amber-800 dark:text-amber-300">
                      RiseID Mismatches ({discrepancies.riseIdMismatches.length})
                    </h3>
                  </div>
                  <p className="text-amber-700 dark:text-amber-400 mb-4">
                    Email matches but RiseID differs between files (automatically corrected in final output)
                  </p>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-amber-200 dark:divide-amber-800">
                      <thead>
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-amber-600 dark:text-amber-400 uppercase">
                            Email
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-amber-600 dark:text-amber-400 uppercase">
                            Payout RiseID
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-amber-600 dark:text-amber-400 uppercase">
                            Correct RiseID
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-amber-600 dark:text-amber-400 uppercase">
                            Amount
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-amber-600 dark:text-amber-400 uppercase">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-200 dark:divide-amber-800">
                        {discrepancies.riseIdMismatches.slice(0, 10).map((entry, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2 text-sm text-amber-800 dark:text-amber-300">
                              {entry.paymentMethodEmail}
                            </td>
                            <td className="px-4 py-2 text-sm text-amber-800 dark:text-amber-300 font-mono">
                              {entry.payoutRiseId}
                            </td>
                            <td className="px-4 py-2 text-sm text-amber-800 dark:text-amber-300 font-mono">
                              {entry.correctRiseId}
                            </td>
                            <td className="px-4 py-2 text-sm text-amber-800 dark:text-amber-300 text-right">
                              ${entry.disbursementAmount?.toFixed(2) || '0.00'}
                            </td>
                            <td className="px-4 py-2">
                              <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                                Auto-corrected
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {discrepancies.riseIdMismatches.length > 10 && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                        And {discrepancies.riseIdMismatches.length - 10} more...
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Missing Entries */}
              {discrepancies.missingEntries.length > 0 && (
                <div ref={missRef} className="bg-red-50 dark:bg-red-900/20 rounded-xl p-6 border border-red-200 dark:border-red-800">
                  <div className="flex items-center mb-4">
                    <AlertTriangle className="w-5 h-5 text-red-500 mr-2" />
                    <h3 className="text-lg font-semibold text-red-800 dark:text-red-300">
                      Missing Entries ({discrepancies.missingEntries.length})
                    </h3>
                  </div>
                  <p className="text-red-700 dark:text-red-400 mb-4">
                    Found in payout file but not in RISE file (no matching RiseID or email)
                  </p>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-red-200 dark:divide-red-800">
                      <thead>
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-red-600 dark:text-red-400 uppercase">
                            Payment Method ID
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-red-600 dark:text-red-400 uppercase">
                            Email
                          </th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-red-600 dark:text-red-400 uppercase">
                            Amount
                          </th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-red-600 dark:text-red-400 uppercase">
                            Plan
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-red-200 dark:divide-red-800">
                        {discrepancies.missingEntries.slice(0, 10).map((entry, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2 text-sm text-red-800 dark:text-red-300 font-mono">
                              {entry.paymentMethodId}
                            </td>
                            <td className="px-4 py-2 text-sm text-red-800 dark:text-red-300">
                              {entry.paymentMethodEmail}
                            </td>
                            <td className="px-4 py-2 text-sm text-red-800 dark:text-red-300 text-right">
                              ${entry.disbursementAmount?.toFixed(2) || '0.00'}
                            </td>
                            <td className="px-4 py-2 text-sm text-red-800 dark:text-red-300">
                              {entry.plan}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {discrepancies.missingEntries.length > 10 && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-2">
                        And {discrepancies.missingEntries.length - 10} more...
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* No Discrepancies Message */}
              {totalDiscrepancies === 0 && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-8 border border-emerald-200 dark:border-emerald-800 text-center">
                  <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-emerald-800 dark:text-emerald-300 mb-2">
                    No Discrepancies Found
                  </h3>
                  <p className="text-emerald-700 dark:text-emerald-400">
                    All data appears to be consistent between the RISE and Payout files.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <div className="flex items-center justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};