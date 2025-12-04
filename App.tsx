// App.tsx
import React, { useState } from "react";
import {
  View,
  Text,
  Button,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Device } from "react-native-ble-plx";
import { useBle } from "./src/useBle";
import { Container } from "./components/Container";

// TODO: replace with your real UUIDs
const SERVICE_UUID = "YOUR_SERVICE_UUID_HERE";
const CHARACTERISTIC_UUID = "YOUR_CHARACTERISTIC_UUID_HERE";

const App = () => {
  const {
    isScanning,
    devices,
    connectedDevice,
    startScan,
    stopScan,
    connectToDevice,
    disconnectFromDevice,
    readCharacteristic,
    // subscribeToCharacteristic, // ready for later
  } = useBle();

  const [lastValue, setLastValue] = useState<string | null>(null);

  const handleRead = async () => {
    const value = await readCharacteristic(SERVICE_UUID, CHARACTERISTIC_UUID);
    if (value !== undefined) {
      setLastValue(value ?? null);
    }
  };

  const renderDeviceItem = ({ item }: { item: Device }) => (
    <TouchableOpacity
      style={styles.deviceItem}
      onPress={() => connectToDevice(item)}
    >
      <Text style={styles.deviceName}>{item.name || "Unnamed device"}</Text>
      <Text style={styles.deviceId}>{item.id}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaProvider>
      <Container>
        <View style={styles.container}>
          <Text style={styles.title}>React Native BLE Demo</Text>

          {/* Scan controls */}
          <View style={styles.row}>
            <View style={styles.buttonWrapper}>
              <Button
                title={isScanning ? "Scanning..." : "Start Scan"}
                onPress={startScan}
                disabled={isScanning}
              />
            </View>
            <View style={styles.buttonWrapper}>
              <Button
                title="Stop Scan"
                onPress={stopScan}
                disabled={!isScanning}
              />
            </View>
          </View>

          {/* Connected device info */}
          <Text style={styles.subtitle}>
            Connected to:{" "}
            {connectedDevice
              ? connectedDevice.name || connectedDevice.id
              : "No device"}
          </Text>

          {connectedDevice && (
            <View style={styles.buttonWrapper}>
              <Button title="Disconnect" onPress={disconnectFromDevice} />
            </View>
          )}

          {/* Devices list */}
          <Text style={styles.sectionTitle}>Discovered Devices:</Text>
          <FlatList
            data={devices}
            keyExtractor={(item) => item.id}
            renderItem={renderDeviceItem}
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                {isScanning
                  ? "Scanning for devices..."
                  : "No devices yet. Press 'Start Scan'."}
              </Text>
            }
            style={styles.list}
          />

          {/* Read characteristic section */}
          {connectedDevice && (
            <View style={styles.readContainer}>
              <Button title="Read Characteristic" onPress={handleRead} />
              <Text style={styles.readValueLabel}>Last value (base64):</Text>
              <Text style={styles.readValue}>
                {lastValue ?? "No value read yet"}
              </Text>
            </View>
          )}
        </View>
      </Container>
    </SafeAreaProvider>
  );
};

export default App;

// --------- Styles ---------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "center",
  },
  row: {
    flexDirection: "row",
    marginBottom: 12,
    justifyContent: "center",
  },
  buttonWrapper: {
    marginHorizontal: 6,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 8,
    textAlign: "center",
  },
  sectionTitle: {
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 4,
  },
  list: {
    flexGrow: 0,
    maxHeight: 260,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  deviceItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  deviceName: {
    fontSize: 14,
    fontWeight: "500",
  },
  deviceId: {
    fontSize: 11,
    color: "#666",
  },
  emptyText: {
    padding: 10,
    fontSize: 12,
    color: "#777",
    textAlign: "center",
  },
  readContainer: {
    marginTop: 24,
  },
  readValueLabel: {
    marginTop: 8,
    fontWeight: "500",
  },
  readValue: {
    marginTop: 4,
    fontSize: 12,
    color: "#333",
  },
});
