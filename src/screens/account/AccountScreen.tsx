import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTheme } from '../../theme';
import { useSessionStore } from '../../store/useSessionStore';
import { Button, Card, Avatar, Banner } from '../../components/ui';
import { LogOut, User, MapPin, Phone } from 'lucide-react-native';

export function AccountScreen() {
  const { colors, typography, spacing } = useTheme();
  const { agent, user, logout } = useSessionStore();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ padding: spacing.md }}>
        {/* Profile Card */}
        <Card style={{ marginBottom: spacing.md }}>
          <View style={{ alignItems: 'center', paddingVertical: spacing.lg }}>
            <Avatar
              size={80}
              source={agent?.photo}
              name={agent?.nom}
              style={{ marginBottom: spacing.md }}
            />
            <Text style={[typography.h2, { color: colors.textPrimary, marginBottom: spacing.xs }]}>
              {agent?.nom}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>
              {agent?.codeAgent ? `Agent: ${agent.codeAgent}` : 'Agent'}
            </Text>
          </View>

          <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm }}>
              <Phone size={18} color={colors.textSecondary} style={{ marginRight: spacing.sm }} />
              <Text style={[typography.body, { color: colors.textPrimary }]}>
                {agent?.telephone}
              </Text>
            </View>
            {agent?.localisationPoint && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <MapPin size={18} color={colors.textSecondary} style={{ marginRight: spacing.sm }} />
                <Text style={[typography.body, { color: colors.textPrimary }]}>
                  {agent.localisationPoint}
                </Text>
              </View>
            )}
          </View>
        </Card>

        {/* User Info Card */}
        {user && (
          <Card style={{ marginBottom: spacing.md }}>
            <View style={{ padding: spacing.md }}>
              <Text style={[typography.h3, { color: colors.textPrimary, marginBottom: spacing.md }]}>
                Informations du compte
              </Text>
              <View style={{ marginBottom: spacing.sm }}>
                <Text style={[typography.small, { color: colors.textSecondary }]}>
                  ID Utilisateur
                </Text>
                <Text style={[typography.body, { color: colors.textPrimary }]}>
                  {user.id}
                </Text>
              </View>
              {user.email && (
                <View style={{ marginBottom: spacing.sm }}>
                  <Text style={[typography.small, { color: colors.textSecondary }]}>
                    Email
                  </Text>
                  <Text style={[typography.body, { color: colors.textPrimary }]}>
                    {user.email}
                  </Text>
                </View>
              )}
            </View>
          </Card>
        )}

        {/* Logout Button */}
        <Button
          variant="secondary"
          label="Se déconnecter"
          icon={<LogOut size={20} />}
          onPress={handleLogout}
          disabled={isLoggingOut}
          style={{ marginBottom: spacing.lg }}
        />
      </View>
    </ScrollView>
  );
}
