import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { AppColors } from "../theme";

export function SectionCard({
  title,
  colors,
  children,
}: {
  title: string;
  colors: AppColors;
  children: React.ReactNode;
}) {
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  colors,
  secondary,
}: {
  label: string;
  onPress: () => void;
  colors: AppColors;
  secondary?: boolean;
}) {
  return (
    <Pressable style={[styles.button, { backgroundColor: secondary ? colors.border : colors.primary }]} onPress={onPress}>
      <Text style={[styles.buttonText, { color: secondary ? colors.text : "#fff" }]}>{label}</Text>
    </Pressable>
  );
}

export function LabeledInput({
  value,
  onChangeText,
  placeholder,
  colors,
  multiline,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  colors: AppColors;
  multiline?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.sub}
      multiline={multiline}
      style={[
        styles.input,
        {
          color: colors.text,
          borderColor: colors.border,
          minHeight: multiline ? 120 : undefined,
          textAlignVertical: multiline ? "top" : "auto",
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  cardTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8 },
  button: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonText: { fontSize: 16, fontWeight: "700" },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    marginVertical: 8,
  },
});

