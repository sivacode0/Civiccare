/// <reference types="nativewind/types" />

import 'react-native';

declare module 'react-native' {
  interface ViewProps {
    className?: string;
  }
  interface TextProps {
    className?: string;
  }
  interface ScrollViewProps {
    className?: string;
  }
  interface PressableProps {
    className?: string;
  }
  interface TextInputProps {
    className?: string;
  }
  interface TouchableOpacityProps {
    className?: string;
  }
  interface ImageProps {
    className?: string;
  }
}

declare module 'lucide-react-native' {
  import { SvgProps } from 'react-native-svg';
  export interface LucideProps extends SvgProps {
    size?: string | number;
    absoluteStrokeWidth?: boolean;
    className?: string;
  }
}

declare module '*.css';
