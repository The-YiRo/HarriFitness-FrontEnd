import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import BackButton from "../buttons/BackButton";
import { useTheme } from "../../context/ThemeContext";
import { BACKEND_URL } from "../../utils/api";

export default function ChatScreen({ route }) {
  const { theme } = useTheme();
  const styles = getStyles(theme);

  // Extraemos parámetros de navegación
  const rutinaActual = route?.params?.rutinaActual;
  const descripcionRutina = route?.params?.descripcionRutina;
  const origen = route?.params?.origen;

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef();

  // useEffect para enviar el mensaje inicial SOLO si estamos en un video
  useEffect(() => {
    // Si el origen es general (Home o AllRoutines), abortamos la petición inicial.
    // El chat se quedará vacío esperando a que el usuario escriba.
    if (origen === "general") {
      return; 
    }

    const fetchInitialMessage = async () => {
      setIsTyping(true);
      try {
        const response = await fetch(`${BACKEND_URL}/chat/mensaje`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ 
            prompt: "", 
            rutinaActual: rutinaActual || "General",
            descripcionRutina: descripcionRutina || "Sin descripción",
            esMensajeInicial: true,
            origen: origen 
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error("Error en el servidor");
        }

        const botResponse = {
          id: Date.now().toString(),
          text: data.respuesta,
          sender: "bot",
        };

        setMessages([botResponse]);
      } catch (error) {
        console.error("Error al conectar con el HarriBot en el mensaje inicial:", error);
        setMessages([
          {
            id: Date.now().toString(),
            text: "¡Hola! Soy HarriBot. ¿Tienes alguna duda sobre tu rutina de hoy?",
            sender: "bot",
          }
        ]);
      } finally {
        setIsTyping(false);
      }
    };

    fetchInitialMessage();
  }, [rutinaActual, origen]); 

  const sendMessage = async () => {
    if (inputText.trim() === "") return;

    const textToSend = inputText.trim();
    const newUserMessage = {
      id: Date.now().toString(),
      text: textToSend,
      sender: "user",
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setInputText("");
    setIsTyping(true);

    try {
      const response = await fetch(`${BACKEND_URL}/chat/mensaje`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          prompt: textToSend,
          rutinaActual: rutinaActual || "General",
          descripcionRutina: descripcionRutina || "Sin descripción",
          esMensajeInicial: false,
          origen: origen || "rutina",
          historial: messages.map(msg => ({
             role: msg.sender === 'user' ? 'user' : 'assistant',
             content: msg.text
          }))
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error("Error en el servidor");
      }

      const botResponse = {
        id: (Date.now() + 1).toString(),
        text: data.respuesta,
        sender: "bot",
      };

      setMessages((prev) => [...prev, botResponse]);
    } catch (error) {
      console.error("Error al conectar con el HarriBot:", error);
      const errorResponse = {
        id: (Date.now() + 1).toString(),
        text: "Hubo un problema de conexión. Asegúrate de que el servidor esté encendido.",
        sender: "bot",
      };
      setMessages((prev) => [...prev, errorResponse]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <BackButton />
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View
            style={[
              styles.bubble,
              item.sender === "user" ? styles.userBubble : styles.botBubble,
            ]}
          >
            <Text
              style={item.sender === "user" ? styles.userText : styles.botText}
            >
              {item.text}
            </Text>
          </View>
        )}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
      />

      {isTyping && (
        <Text style={styles.typing}>HarriBot está escribiendo...</Text>
      )}

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder={origen === "general" ? "Pregúntame sobre fitness..." : "Escribe tu duda sobre la rutina..."}
          placeholderTextColor={theme.textSecondary}
        />
        <TouchableOpacity onPress={sendMessage} style={styles.sendButton} disabled={isTyping}>
          <Ionicons name="send" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
      paddingTop: 50,
    },
    messagesList: {
      padding: 20,
    },
    bubble: {
      padding: 15,
      borderRadius: 20,
      marginBottom: 10,
      maxWidth: "80%",
    },
    userBubble: {
      alignSelf: "flex-end",
      backgroundColor: theme.primary,
    },
    botBubble: {
      alignSelf: "flex-start",
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
    },
    userText: {
      color: "#FFFFFF",
    },
    botText: {
      color: theme.textPrimary,
    },
    typing: {
      marginLeft: 20,
      color: theme.textSecondary,
      fontStyle: "italic",
      marginBottom: 10,
    },
    inputContainer: {
      flexDirection: "row",
      padding: 15,
      backgroundColor: theme.card,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    input: {
      flex: 1,
      backgroundColor: theme.background,
      borderRadius: 20,
      paddingHorizontal: 15,
      marginRight: 10,
      color: theme.textPrimary,
    },
    sendButton: {
      backgroundColor: theme.primary,
      padding: 15,
      borderRadius: 50,
    },
  });