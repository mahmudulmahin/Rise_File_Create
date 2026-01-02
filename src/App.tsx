import { useState } from 'react';
  import { FileText, Zap, AlertCircle, CheckCircle, Accessibility as Processing } from 'lucide-react';
  import { FileUpload } from './components/FileUpload';
  import { ProcessingResults } from './components/ProcessingResults';
  import { ThemeToggle } from './components/ThemeToggle';
  import { useTheme } from './hooks/useTheme';
  import { parseCSV } from './utils/csvUtils';
  import { processPaymentData } from './utils/paymentProcessor2';
  import { ProcessedPayment, ProcessingStats, DiscrepancyData } from './types';

interface ProcessingState {
  isProcessing: boolean;
  progress: number;
  status: string;
}

function App() {
  const { isDark, toggleTheme } = useTheme();
  const [riseFile, setRiseFile] = useState<File | null>(null);
  const [payoutFile, setPayoutFile] = useState<File | null>(null);
  const [processingState, setProcessingState] = useState<ProcessingState>({
    isProcessing: false,
    progress: 0,
    status: ''
  });
  const [results, setResults] = useState<{
    payments: ProcessedPayment[];
    stats: ProcessingStats;
    discrepancies: DiscrepancyData;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleProcess = async () => {
    if (!riseFile || !payoutFile) {
      setError('Please upload both files before processing');
      return;
    }

    setError(null);
    setProcessingState({ isProcessing: true, progress: 0, status: 'Initializing...' });

    try {
      // Parse RISE file
      setProcessingState({ isProcessing: true, progress: 25, status: 'Parsing RISE file...' });
      const riseData = await parseCSV(riseFile);
      
      // Parse Payout file
      setProcessingState({ isProcessing: true, progress: 50, status: 'Parsing Payout file...' });
      const payoutData = await parseCSV(payoutFile);
      
      // Process data
      setProcessingState({ isProcessing: true, progress: 75, status: 'Processing payments...' });
      const { processedPayments, stats, discrepancies } = processPaymentData(riseData, payoutData);
      
      // Complete
      setProcessingState({ isProcessing: true, progress: 100, status: 'Complete!' });
      
      setTimeout(() => {
        setResults({
          payments: processedPayments,
          stats,
          discrepancies
        });
        setProcessingState({ isProcessing: false, progress: 0, status: '' });
      }, 500);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during processing');
      setProcessingState({ isProcessing: false, progress: 0, status: '' });
    }
  };

  const resetState = () => {
    setResults(null);
    setError(null);
    setRiseFile(null);
    setPayoutFile(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-emerald-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-colors duration-300">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200/50 dark:border-gray-700/50 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-500 rounded-lg">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                  RISE Payment Processor
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  v2.0 - Web Edition
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {isDark ? 'Dark' : 'Light'} Mode
              </span>
              <ThemeToggle isDark={isDark} onToggle={toggleTheme} />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!results ? (
          <div className="space-y-8">
            {/* Welcome Section */}
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-500 to-emerald-500 rounded-2xl mb-6">
                <FileText className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                Process Payment Files
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                Upload your RISE and Payout CSV files to generate processed payment data with comprehensive analytics and discrepancy detection.
              </p>
            </div>

            {/* File Upload Section */}
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-8 border border-gray-200/50 dark:border-gray-700/50 shadow-xl">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-6 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-blue-500" />
                Upload Files
              </h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <FileUpload
                  label="RISE File"
                  file={riseFile}
                  onFileSelect={setRiseFile}
                  error={error && !riseFile ? 'RISE file is required' : undefined}
                />
                <FileUpload
                  label="Payout File"
                  file={payoutFile}
                  onFileSelect={setPayoutFile}
                  error={error && !payoutFile ? 'Payout file is required' : undefined}
                />
              </div>

              {/* Error Display */}
              {error && (
                <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start space-x-3">
                  <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-red-800 dark:text-red-300">
                      Processing Error
                    </h4>
                    <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                      {error}
                    </p>
                  </div>
                </div>
              )}

              {/* Processing State */}
              {processingState.isProcessing && (
                <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Processing className="w-5 h-5 text-blue-500 animate-spin" />
                    <span className="text-sm font-medium text-blue-800 dark:text-blue-300">
                      {processingState.status}
                    </span>
                  </div>
                  <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${processingState.progress}%` }}
                    />
                  </div>
                  <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                    {processingState.progress}% complete
                  </div>
                </div>
              )}

              {/* Process Button */}
              <div className="mt-8 flex justify-center">
                <button
                  onClick={handleProcess}
                  disabled={!riseFile || !payoutFile || processingState.isProcessing}
                  className={`
                    px-8 py-4 rounded-xl font-semibold text-white transition-all duration-300 transform
                    ${(!riseFile || !payoutFile || processingState.isProcessing)
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-blue-500 to-emerald-500 hover:from-blue-600 hover:to-emerald-600 hover:scale-105 shadow-lg hover:shadow-xl'
                    }
                  `}
                >
                  {processingState.isProcessing ? (
                    <div className="flex items-center space-x-2">
                      <Processing className="w-4 h-4 animate-spin" />
                      <span>Processing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Zap className="w-4 h-4" />
                      <span>Process Files</span>
                    </div>
                  )}
                </button>
              </div>
            </div>

            {/* Features Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-xl p-6 border border-gray-200/50 dark:border-gray-700/50">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Smart Processing
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  Automatically processes and validates CSV files with intelligent data matching and error detection.
                </p>
              </div>

              <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-xl p-6 border border-gray-200/50 dark:border-gray-700/50">
                <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center mb-4">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Quality Assurance
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  Comprehensive discrepancy detection including duplicates, missing entries, and ID mismatches.
                </p>
              </div>

              <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm rounded-xl p-6 border border-gray-200/50 dark:border-gray-700/50">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                  Instant Results
                </h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  Get processed results instantly with downloadable CSV files and summary statistics.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <ProcessingResults
            payments={results.payments}
            stats={results.stats}
            discrepancies={results.discrepancies}
            onClose={resetState}
          />
        )}
      </main>
    </div>
  );
}

export default App;