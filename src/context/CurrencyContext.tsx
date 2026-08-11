import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Currency {
  code: string;
  symbol: string;
  rate: number; // 1 USD = X Currency Units
  name: string;
  flag: string;
}

interface CurrencyContextType {
  selectedCurrency: Currency;
  currencies: Currency[];
  changeCurrency: (code: string) => void;
  convertAmount: (amountInUSD: number) => number;
  formatAmount: (amountInUSD: number) => string;
  lastUpdated: Date;
  isFluctuating: boolean;
  toggleFluctuation: () => void;
  refreshRates: () => Promise<void>;
  isLoadingRates: boolean;
  ratesSource: string;
}

const INITIAL_CURRENCIES: Currency[] = [
  { code: 'USD', symbol: '$', rate: 1.0, name: 'United States Dollar', flag: '🇺🇸' },
  { code: 'EUR', symbol: '€', rate: 0.92, name: 'Euro', flag: '🇪🇺' },
  { code: 'GBP', symbol: '£', rate: 0.79, name: 'British Pound', flag: '🇬🇧' },
  { code: 'JPY', symbol: '¥', rate: 155.40, name: 'Japanese Yen', flag: '🇯🇵' },
  { code: 'CAD', symbol: 'CA$', rate: 1.37, name: 'Canadian Dollar', flag: '🇨🇦' },
  { code: 'AUD', symbol: 'A$', rate: 1.50, name: 'Australian Dollar', flag: '🇦🇺' }
];

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currencies, setCurrencies] = useState<Currency[]>(() => {
    const saved = localStorage.getItem('expenses_currencies');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Ensure standard structure is matched
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error('Error loading currencies:', e);
      }
    }
    return INITIAL_CURRENCIES;
  });

  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState<string>(() => {
    return localStorage.getItem('expenses_selected_currency_code') || 'USD';
  });

  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isFluctuating, setIsFluctuating] = useState<boolean>(true);
  const [isLoadingRates, setIsLoadingRates] = useState<boolean>(false);
  const [ratesSource, setRatesSource] = useState<string>('Live FX Feed');

  // Fetch live market FX rates from backend API
  const refreshRates = async () => {
    setIsLoadingRates(true);
    try {
      const res = await fetch('/api/currency-rates');
      const data = await res.json();
      if (res.ok && data.success && data.rates) {
        setCurrencies((prev) =>
          prev.map((c) => {
            if (data.rates[c.code] !== undefined) {
              return { ...c, rate: data.rates[c.code] };
            }
            return c;
          })
        );
        if (data.source) setRatesSource(data.source);
        setLastUpdated(new Date());
      }
    } catch (err) {
      console.error('Error refreshing rates:', err);
    } finally {
      setIsLoadingRates(false);
    }
  };

  // Fetch rates on mount
  useEffect(() => {
    refreshRates();
  }, []);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('expenses_selected_currency_code', selectedCurrencyCode);
  }, [selectedCurrencyCode]);

  useEffect(() => {
    localStorage.setItem('expenses_currencies', JSON.stringify(currencies));
  }, [currencies]);

  // Simulate live rate fluctuations
  useEffect(() => {
    if (!isFluctuating) return;

    const interval = setInterval(() => {
      setCurrencies((prevCurrencies) => {
        const updated = prevCurrencies.map((curr) => {
          if (curr.code === 'USD') return curr; // USD is the base reference

          // Random fluctuation between -0.15% and +0.15%
          const pct = (Math.random() - 0.5) * 0.003;
          const newRate = curr.rate * (1 + pct);
          
          return {
            ...curr,
            rate: parseFloat(newRate.toFixed(4))
          };
        });
        return updated;
      });
      setLastUpdated(new Date());
    }, 6000); // update rates every 6 seconds

    return () => clearInterval(interval);
  }, [isFluctuating]);

  const selectedCurrency = currencies.find((c) => c.code === selectedCurrencyCode) || currencies[0];

  const changeCurrency = (code: string) => {
    if (currencies.some((c) => c.code === code)) {
      setSelectedCurrencyCode(code);
    }
  };

  const convertAmount = (amountInUSD: number): number => {
    return amountInUSD * selectedCurrency.rate;
  };

  const formatAmount = (amountInUSD: number): string => {
    const converted = convertAmount(amountInUSD);
    
    // Formatting options depending on currency code
    if (selectedCurrency.code === 'JPY') {
      return `${selectedCurrency.symbol}${Math.round(converted).toLocaleString('en-US')}`;
    }
    return `${selectedCurrency.symbol}${converted.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  const toggleFluctuation = () => {
    setIsFluctuating(prev => !prev);
  };

  return (
    <CurrencyContext.Provider
      value={{
        selectedCurrency,
        currencies,
        changeCurrency,
        convertAmount,
        formatAmount,
        lastUpdated,
        isFluctuating,
        toggleFluctuation,
        refreshRates,
        isLoadingRates,
        ratesSource
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
