import type React from 'react';
import type { ApexOptions } from 'apexcharts';

// Host compatibility declaration: use the installed ApexCharts domain types,
// not unrestricted values for chart series or configuration.
declare module 'react-apexcharts' {
  export interface Props {
    type?: NonNullable<ApexOptions['chart']>['type'];
    series?: ApexOptions['series'];
    width?: string | number;
    height?: string | number;
    options?: ApexOptions;
  }
  export default class ReactApexChart extends React.Component<Props> {}
}
