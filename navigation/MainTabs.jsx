import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";

// Importamos el Home unificado desde shared
import Home from "../app/shared/Home"; 
import Search from "../app/shared/Search";
import Profile from "../app/shared/Profile";
import Progress from "../app/shared/Progress";
import AdminPanel from "../app/admin/AdminPanel"; 

const Tab = createBottomTabNavigator();

export default function MainTabs({ userRole, onLogoutPress, onRoleChange }) {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
        },
      }}
    >
      {/* 1. PESTAÑA INICIO */}
      <Tab.Screen
        name="Home"
        options={{
          title: "Inicio",
          tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
        }}
      >
        {(props) => <Home {...props} userRole={userRole} />}
      </Tab.Screen>

      {/* 2. PESTAÑA EXPLORAR */}
      <Tab.Screen
        name="Search"
        component={Search}
        options={{
          title: "Explorar",
          tabBarIcon: ({ color }) => <Ionicons name="search" size={24} color={color} />,
        }}
      />

      {/* ¡PANTALLA DE PROGRESO / PANEL RECONECTADA! */}
      <Tab.Screen
        name="Progress"
        options={{
          title: "Panel",
          tabBarIcon: ({ color }) => <Ionicons name="grid" size={24} color={color} />,
        }}
      >
        {(props) => <Progress {...props} userRole={userRole} />}
      </Tab.Screen>

      {/* 4. PESTAÑA PERFIL */}
      <Tab.Screen
        name="Profile"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color }) => <Ionicons name="person" size={24} color={color} />,
        }}
      >
        {(props) => (
          <Profile
            {...props}
            onLogoutPress={onLogoutPress}
            onRoleChange={onRoleChange}
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}