import { View, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import React, { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";

export default function CustomInput({ isPassword, editable = true, ...props }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <View style={[styles.container, !editable && styles.disabledContainer]}>
      <TextInput
        style={styles.input}
        secureTextEntry={isPassword && !isPasswordVisible}
        editable={editable}
        placeholderTextColor={theme.textSecondary} // Color dinámico para el placeholder
        {...props}
      />
      {isPassword && (
        <TouchableOpacity
          style={styles.iconContainer}
          onPress={() => setIsPasswordVisible(!isPasswordVisible)}
          disabled={!editable}
        >
          <Ionicons
            name={isPasswordVisible ? "eye-off" : "eye"}
            size={24}
            color={!editable ? theme.border : theme.textSecondary}
          />
        </TouchableOpacity>
      )}
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.card, // Fondo dinámico
      borderRadius: 10,
      marginBottom: 15,
      borderWidth: 1,
      borderColor: theme.border, // Borde dinámico
    },
    disabledContainer: {
      backgroundColor: theme.background, // Color de fondo cuando está deshabilitado
    },
    input: {
      flex: 1,
      padding: 15,
      fontSize: 16,
      color: theme.textPrimary, // Color del texto escrito
    },
    iconContainer: {
      padding: 15,
    },
  });
