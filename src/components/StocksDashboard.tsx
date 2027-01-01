import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type {
  StockCardMetric,
  StockHero,
  StockPoint,
  StockQuote,
  StockRange,
  StocksResponse,
  TimeFormat,
} from '../types';
import {
  STOCK_RANGES,
  formatChartTooltipTime,
  formatExchangeName,
  formatHeroValue,
  formatMarketCap,
  formatMarketState,
  formatMarketTimestamp,
  formatStockDelta,
  formatStockPct,
  formatStockValue,
} from '../utils/stocks';
import { StockChart } from './StockChart';
import { StockCard } from './StockCard';
import { StockLogo } from './StockLogo';
import { readStorage, readStorageJSON, writeStorage, writeStorageJSON } from '../utils/storage';

export var STOCKS_STORAGE_KEY = 'glance:lastStocks:v1';

interface StocksDashboardProps {
  isActive: boolean;
  preload?: boolean;
  timeFormat: TimeFormat;
  cardMetric: StockCardMetric;
  defaultSymbol?: string;
