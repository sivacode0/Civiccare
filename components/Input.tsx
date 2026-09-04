import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  StyleSheet, 
  TouchableOpacity, 
  TextInputProps,
  ViewStyle
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Eye, EyeOff } from 'lucide-react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  secureTextEntry?: boolean;
  containerStyle?: ViewStyle;
}

export default function Input({
  label,
  error,
  secureTextEntry = false,
  containerStyle,
  style,
  ...props
}: InputProps) {
  const { colors: Colors } = useTheme();
  const styles = React.useMemo(() => getStyles(Colors), [Colors]);

  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const shouldHideText = secureTextEntry && !isPasswordVisible;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      
      <View style={[
        styles.inputWrapper, 
        props.multiline ? styles.multilineWrapper : null,
        isFocused && styles.focusedWrapper, 
        error ? styles.errorWrapper : null
      ]}>
        <TextInput
          style={[
            styles.input, 
            props.multiline ? styles.multilineInput : null,
            style
          ]}
          placeholderTextColor={Colors.secondaryText}
          secureTextEntry={shouldHideText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...props}
        />
        
        {secureTextEntry ? (
          <TouchableOpacity 
            onPress={() => setIsPasswordVisible(!isPasswordVisible)} 
            style={styles.iconContainer}
            activeOpacity={0.7}
          >
            {isPasswordVisible ? (
              <EyeOff size={20} color={Colors.secondaryText} />
            ) : (
              <Eye size={20} color={Colors.secondaryText} />
            )}
          </TouchableOpacity>
        ) : null}
      </View>
      
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const getStyles = (Colors: any) => StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.secondaryText,
    marginBottom: 8,
  },
  inputWrapper: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
  },
  multilineWrapper: {
    height: undefined,
    minHeight: 120,
    alignItems: 'flex-start',
    paddingVertical: 14,
  },
  focusedWrapper: {
    borderColor: Colors.primaryLight,
  },
  errorWrapper: {
    borderColor: Colors.error,
  },
  input: {
    flex: 1,
    height: '100%',
    color: Colors.text,
    fontSize: 16,
  },
  multilineInput: {
    height: undefined,
    minHeight: 92,
    textAlignVertical: 'top',
  },
  iconContainer: {
    padding: 4,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginTop: 4,
    fontWeight: '500',
  },
});
