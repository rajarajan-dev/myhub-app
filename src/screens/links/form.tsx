import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Button, IconButton, Portal, Snackbar, Switch, Text, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type ItemGroup, type LinkRecord } from "@/data";
import { DataValidationError } from "@/data/validation";
import { getLinksCopy } from "@/localization/screens/links";
import { GroupPicker } from "@/screens/shared/GroupFilterBar";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { getLinkForm, saveLink, type LinkForm } from "./links.logic";

export default function LinkFormScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getLinksCopy(settings.language);
  const params = useLocalSearchParams<{ id?: string | string[]; groupId?: string | string[] }>();
  const linkId = Array.isArray(params.id) ? params.id[0] : params.id;
  const defaultGroupId = Array.isArray(params.groupId) ? params.groupId[0] : params.groupId;
  const [editingLink, setEditingLink] = useState<LinkRecord | null>(null);
  const [form, setForm] = useState<LinkForm>(() => getLinkForm(null, defaultGroupId ?? null));
  const [groups, setGroups] = useState<ItemGroup[]>([]);
  const [loading, setLoading] = useState(Boolean(linkId));
  const [saving, setSaving] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void getDataLayer().then((data) => data.groups.list("link")).then((items) => { if (active) setGroups(items); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!linkId) return;
    let active = true;
    void getDataLayer().then((data) => data.links.getById(linkId)).then((link) => {
      if (!active) return;
      if (!link) { setMessage(copy.loadError); return; }
      setEditingLink(link);
      setForm(getLinkForm(link));
    }).catch(() => { if (active) setMessage(copy.loadError); }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [copy.loadError, linkId]);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (event) => { setKeyboardVisible(true); setKeyboardHeight(event.endCoordinates.height); });
    const hide = Keyboard.addListener("keyboardDidHide", () => { setKeyboardVisible(false); setKeyboardHeight(0); });
    return () => { show.remove(); hide.remove(); };
  }, []);

  const close = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/links");
  };

  const handleSave = async () => {
    if (linkId && !editingLink) return;
    setSaving(true);
    try {
      await saveLink((await getDataLayer()).links, form, editingLink);
      close();
    } catch (error) {
      setMessage(error instanceof DataValidationError
        ? error.field === "title" ? copy.invalidTitle : copy.invalidUrl
        : copy.saveError);
    } finally { setSaving(false); }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" style={{ backgroundColor: theme.colors.background }} edges={["top", "bottom", "left", "right"]}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={{ height: 52, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <IconButton icon="close" accessibilityLabel={copy.cancel} onPress={close} />
            <Text variant="titleMedium" style={{ fontFamily: "Inter_600SemiBold", color: theme.colors.onSurface }}>{editingLink ? copy.edit : copy.create}</Text>
            <Button mode="text" onPress={() => void handleSave()} loading={saving} disabled={saving || loading || Boolean(linkId && !editingLink)}>{copy.save}</Button>
          </View>
          {loading ? <View style={{ flex: 1 }} /> : (
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
              <TextInput mode="outlined" placeholder={copy.titleLabel} value={form.title} onChangeText={(title) => setForm((current) => ({ ...current, title }))} autoCapitalize="sentences" returnKeyType="done" submitBehavior="blurAndSubmit" onSubmitEditing={Keyboard.dismiss} style={{ marginTop: 8, marginBottom: 12, backgroundColor: theme.colors.surface }} accessibilityLabel={copy.titleLabel} />
              <TextInput mode="outlined" placeholder={copy.urlLabel} value={form.url} onChangeText={(url) => setForm((current) => ({ ...current, url }))} keyboardType="url" autoCapitalize="none" autoCorrect={false} returnKeyType="done" submitBehavior="blurAndSubmit" onSubmitEditing={Keyboard.dismiss} style={{ marginBottom: 12, backgroundColor: theme.colors.surface }} accessibilityLabel={copy.urlLabel} />
              <GroupPicker groups={groups} groupId={form.groupId} language={settings.language}
                onChange={(groupId) => setForm((current) => ({ ...current, groupId }))}
                onCreate={async (name, color) => { const repository = (await getDataLayer()).groups; const group = await repository.create({ name, color, feature: "link" }); setGroups((current) => [...current, group].sort((a, b) => a.name.localeCompare(b.name))); return group; }}
                onRename={async (id, name) => { await (await getDataLayer()).groups.update(id, { name }); setGroups((current) => current.map((group) => group.id === id ? { ...group, name } : group).sort((a, b) => a.name.localeCompare(b.name))); }}
                onSetColor={async (id, color) => { await (await getDataLayer()).groups.update(id, { color }); setGroups((current) => current.map((group) => group.id === id ? { ...group, color } : group)); }}
                onDelete={async (id) => { await (await getDataLayer()).groups.softDelete(id); setGroups((current) => current.filter((group) => group.id !== id)); }} />
              <TextInput mode="outlined" placeholder={copy.descriptionLabel} value={form.description} onChangeText={(description) => setForm((current) => ({ ...current, description }))} multiline numberOfLines={4} textAlignVertical="top" style={{ minHeight: 100, marginBottom: 8, backgroundColor: theme.colors.surface }} accessibilityLabel={copy.descriptionLabel} />
              <View style={{ minHeight: 48, marginVertical: 6, flexDirection: "row", alignItems: "center" }}>
                <MaterialCommunityIcons name="star-outline" size={20} color={APP_COLORS.warning} />
                <Text style={{ flex: 1, marginLeft: 12, color: theme.colors.onSurface }}>{form.isFavorite ? copy.removeFavorite : copy.addFavorite}</Text>
                <Switch value={form.isFavorite} onValueChange={(isFavorite) => setForm((current) => ({ ...current, isFavorite }))} color={APP_COLORS.primary} accessibilityLabel={form.isFavorite ? copy.removeFavorite : copy.addFavorite} />
              </View>
            </ScrollView>
          )}
        </KeyboardAvoidingView>
        <Snackbar visible={Boolean(message)} onDismiss={() => setMessage("")}>{message}</Snackbar>
        {keyboardVisible ? (
          <Portal><View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: keyboardHeight, alignItems: "flex-end", paddingHorizontal: 16, paddingVertical: 4, backgroundColor: theme.colors.surface, borderTopWidth: 1, borderTopColor: theme.colors.outlineVariant }}><Button icon="check" mode="text" onPress={Keyboard.dismiss}>{copy.done}</Button></View></Portal>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
