import { APP_COLORS } from "@/constants/app";
import { getDataLayer, type LinkRecord } from "@/data";
import { DataValidationError } from "@/data/validation";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as Linking from "expo-linking";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  FAB,
  IconButton,
  SegmentedButtons,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppSettings } from "@/settings/AppSettingsProvider";
import { getLinksCopy } from "@/localization/screens/links";
import {
  deleteLink as deleteLinkRecord,
  filterLinks,
  getLinkForm,
  saveLink as saveLinkRecord,
  toggleLinkFavorite,
  type LinkFilter,
  type LinkForm,
} from "./links.logic";

export default function LinksScreen() {
  const theme = useTheme();
  const { settings } = useAppSettings();
  const copy = getLinksCopy(settings.language);
  const [links, setLinks] = useState<LinkRecord[]>([]);
  const [filter, setFilter] = useState<LinkFilter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [editingLink, setEditingLink] = useState<LinkRecord | null>(null);
  const [form, setForm] = useState<LinkForm>(() => getLinkForm());
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState("");

  const loadLinks = useCallback(async () => {
    try {
      const repository = (await getDataLayer()).links;
      setLinks(
        await repository.list({
          isFavorite: filter === "favorites" ? true : undefined,
        }),
      );
      setError("");
    } catch {
      setError(copy.loadError);
    } finally {
      setLoading(false);
    }
  }, [copy.loadError, filter]);

  useEffect(() => {
    void Promise.resolve().then(loadLinks);
  }, [loadLinks]);

  useEffect(() => {
    const showSubscription = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const visibleLinks = useMemo(() => {
    return filterLinks(links, search);
  }, [links, search]);

  const openCreateDialog = () => {
    setEditingLink(null);
    setForm(getLinkForm());
    setDialogVisible(true);
  };

  const openEditDialog = (link: LinkRecord) => {
    setEditingLink(link);
    setForm(getLinkForm(link));
    setDialogVisible(true);
  };

  const dismissFormOrKeyboard = () => {
    if (keyboardVisible) {
      Keyboard.dismiss();
      return;
    }
    setDialogVisible(false);
  };

  const saveLink = async () => {
    setSaving(true);
    try {
      const repository = (await getDataLayer()).links;
      const result = await saveLinkRecord(repository, form, editingLink);
      setDialogVisible(false);
      setSnackbar(result === "updated" ? copy.updated : copy.saved);
      await loadLinks();
    } catch (caughtError) {
      setSnackbar(
        caughtError instanceof DataValidationError
          ? caughtError.field === "title" ? copy.invalidTitle : copy.invalidUrl
          : copy.saveError,
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleFavorite = async (link: LinkRecord) => {
    try {
      await toggleLinkFavorite((await getDataLayer()).links, link);
      await loadLinks();
    } catch {
      setSnackbar(copy.favoriteError);
    }
  };

  const deleteLink = async (link: LinkRecord) => {
    try {
      await deleteLinkRecord((await getDataLayer()).links, link);
      setSnackbar(copy.deleted);
      await loadLinks();
    } catch {
      setSnackbar(copy.deleteError);
    }
  };

  const openLink = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      setSnackbar(copy.openError);
    }
  };

  const renderLink = ({ item }: { item: LinkRecord }) => (
    <Card
      mode="contained"
      style={{
        marginBottom: 10,
        backgroundColor: theme.colors.surface,
        borderRadius: 6,
      }}
    >
      <Card.Content
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: 12,
        }}
      >
        <View
          style={{
            width: 42,
            height: 42,
            marginRight: 12,
            borderRadius: 12,
            backgroundColor: APP_COLORS.linksLight,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <MaterialCommunityIcons
            name="link-variant"
            size={22}
            color={APP_COLORS.links}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            variant="titleSmall"
            numberOfLines={1}
            style={{ fontFamily: "Inter_600SemiBold" }}
          >
            {item.title}
          </Text>
          <Text
            variant="bodySmall"
            numberOfLines={1}
            onPress={() => void openLink(item.url)}
            style={{ marginTop: 3, color: APP_COLORS.primary }}
          >
            {item.url}
          </Text>
          {item.description ? (
            <Text
              variant="bodySmall"
              numberOfLines={1}
              style={{ marginTop: 3, color: theme.colors.onSurfaceVariant }}
            >
              {item.description}
            </Text>
          ) : null}
        </View>
        <IconButton
          icon={item.isFavorite ? "star" : "star-outline"}
          iconColor={
            item.isFavorite ? APP_COLORS.warning : APP_COLORS.textPlaceholder
          }
          size={20}
          accessibilityLabel={
            item.isFavorite ? copy.removeFavorite : copy.addFavorite
          }
          onPress={() => void toggleFavorite(item)}
        />
        <IconButton
          icon="pencil-outline"
          size={20}
          accessibilityLabel={copy.editItem.replace("{title}", item.title)}
          onPress={() => openEditDialog(item)}
        />
        <IconButton
          icon="delete-outline"
          iconColor={APP_COLORS.highPriority}
          size={20}
          accessibilityLabel={copy.deleteItem.replace("{title}", item.title)}
          onPress={() => void deleteLink(item)}
        />
      </Card.Content>
    </Card>
  );

  return (
    <SafeAreaView
      className="flex-1 bg-background"
      style={{ backgroundColor: theme.colors.background }}
      edges={["top", "left", "right"]}
    >
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 12 }}>
        <Text variant="headlineSmall" style={{ color: theme.colors.onSurface }}>
          {copy.title}
        </Text>
        <Text
          variant="bodyMedium"
          style={{
            marginTop: 4,
            marginBottom: 16,
            color: theme.colors.onSurfaceVariant,
          }}
        >
          {copy.subtitle}
        </Text>
        <TextInput
          mode="outlined"
          placeholder={copy.search}
          value={search}
          onChangeText={setSearch}
          left={<TextInput.Icon icon="magnify" />}
          style={{ marginBottom: 14, backgroundColor: theme.colors.surface }}
          accessibilityLabel={copy.search}
        />
        <SegmentedButtons
          value={filter}
          onValueChange={(value) => setFilter(value as LinkFilter)}
          buttons={[
            { value: "all", label: copy.all },
            { value: "favorites", label: copy.favorites },
          ]}
          style={{ marginBottom: 16 }}
        />

        {loading ? (
          <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            <ActivityIndicator animating color={APP_COLORS.primary} />
          </View>
        ) : error ? (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 20,
            }}
          >
            <Text style={{ color: theme.colors.error, textAlign: "center" }}>
              {error}
            </Text>
            <Button
              onPress={() => {
                setLoading(true);
                void loadLinks();
              }}
            >
              {copy.retry}
            </Button>
          </View>
        ) : visibleLinks.length ? (
          <FlatList
            data={visibleLinks}
            keyExtractor={(item) => item.id}
            renderItem={renderLink}
            contentContainerStyle={{ paddingBottom: 92 }}
            keyboardShouldPersistTaps="handled"
          />
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 24,
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                backgroundColor: APP_COLORS.linksLight,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
              }}
            >
              <MaterialCommunityIcons
                name="link-variant"
                size={30}
                color={APP_COLORS.links}
              />
            </View>
            <Text
              variant="titleMedium"
              style={{ fontFamily: "Inter_600SemiBold" }}
            >
              {search ? copy.noMatch : filter === "favorites" ? copy.noFavorites : copy.empty}
            </Text>
            <Text
              variant="bodyMedium"
              style={{
                marginTop: 6,
                color: theme.colors.onSurfaceVariant,
                textAlign: "center",
              }}
            >
              {search ? copy.trySearch : copy.emptyDescription}
            </Text>
          </View>
        )}
      </View>

      <FAB
        icon="plus"
        label={copy.add}
        color={APP_COLORS.white}
        style={{
          position: "absolute",
          right: 20,
          bottom: 18,
          backgroundColor: APP_COLORS.primary,
        }}
        onPress={openCreateDialog}
        accessibilityLabel={copy.add}
      />

      <Dialog
        visible={dialogVisible}
        onDismiss={dismissFormOrKeyboard}
        style={{ borderRadius: 8 }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Dialog.Title>{editingLink ? copy.edit : copy.create}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label={copy.titleLabel}
              mode="outlined"
              value={form.title}
              onChangeText={(title) =>
                setForm((current) => ({ ...current, title }))
              }
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={Keyboard.dismiss}
              autoCapitalize="sentences"
              style={{
                marginBottom: 12,
                backgroundColor: theme.colors.surface,
              }}
            />
            <TextInput
              label={copy.urlLabel}
              mode="outlined"
              value={form.url}
              onChangeText={(url) =>
                setForm((current) => ({ ...current, url }))
              }
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={Keyboard.dismiss}
              style={{
                marginBottom: 12,
                backgroundColor: theme.colors.surface,
              }}
            />
            <TextInput
              label={copy.descriptionLabel}
              mode="outlined"
              value={form.description}
              onChangeText={(description) =>
                setForm((current) => ({ ...current, description }))
              }
              multiline
              numberOfLines={3}
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={Keyboard.dismiss}
              style={{ backgroundColor: theme.colors.surface }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>{copy.cancel}</Button>
            <Button
              mode="contained"
              onPress={() => void saveLink()}
              loading={saving}
              disabled={saving}
            >
              {copy.save}
            </Button>
          </Dialog.Actions>
        </KeyboardAvoidingView>
      </Dialog>
      <Snackbar
        visible={Boolean(snackbar)}
        onDismiss={() => setSnackbar("")}
        duration={2500}
      >
        {snackbar}
      </Snackbar>
    </SafeAreaView>
  );
}
