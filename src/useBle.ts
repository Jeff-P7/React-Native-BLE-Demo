// src/ble/useBle.ts
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  PermissionsAndroid,
  Platform,
} from "react-native";
import {
  BleManager,
  Device,
  Characteristic,
} from "react-native-ble-plx";

// Single shared BleManager instance
const bleManager = new BleManager();

/**
 * Request Android runtime permissions required for BLE.
 * On iOS this just returns true.
 */
async function requestAndroidPermissions(): Promise<boolean> {
  if (Platform.OS !== "android") return true;

  const permissions = [
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  ];

  const granted = await PermissionsAndroid.requestMultiple(permissions);

  const allGranted = Object.values(granted).every(
    status => status === PermissionsAndroid.RESULTS.GRANTED
  );

  if (!allGranted) {
    Alert.alert(
      "Permissions required",
      "Bluetooth permissions are required to scan for devices."
    );
  }

  return allGranted;
}

export function useBle() {
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<Device | null>(null);

  // We store the scan subscription so we can stop it later
  const scanSubscriptionRef = useRef<any>(null);

  // Cleanup BleManager when hook unmounts
  useEffect(() => {
    return () => {
      bleManager.destroy();
    };
  }, []);

  // ---------- SCANNING ----------

  const startScan = async () => {
    const ok = await requestAndroidPermissions();
    if (!ok) return;

    setDevices([]);
    setIsScanning(true);

    scanSubscriptionRef.current = bleManager.startDeviceScan(
      null, // scan all services
      null,
      (error, device) => {
        if (error) {
          console.log("Scan error:", error);
          setIsScanning(false);
          return;
        }

        if (device) {
          setDevices(prev => {
            const exists = prev.find(d => d.id === device.id);
            if (exists) return prev;
            return [...prev, device];
          });
        }
      }
    );

    // Optional: auto-stop after 10 seconds
    setTimeout(() => stopScan(), 10000);
  };

  const stopScan = () => {
    if (scanSubscriptionRef.current) {
      bleManager.stopDeviceScan();
      scanSubscriptionRef.current = null;
    }
    setIsScanning(false);
  };

  // ---------- CONNECT / DISCONNECT ----------

  const connectToDevice = async (device: Device) => {
    try {
      console.log("Connecting to:", device.id);

      const connected = await bleManager.connectToDevice(device.id);
      console.log("Connected:", connected.id);

      const discoveredDevice = await connected.discoverAllServicesAndCharacteristics();
      console.log("Services and characteristics discovered");

      setConnectedDevice(discoveredDevice);
      stopScan();
    } catch (error) {
      console.log("Connection error:", error);
      Alert.alert("Connection error", "Failed to connect to device.");
    }
  };

  const disconnectFromDevice = async () => {
    if (!connectedDevice) return;
    try {
      console.log("Disconnecting from:", connectedDevice.id);
      await bleManager.cancelDeviceConnection(connectedDevice.id);
      setConnectedDevice(null);
    } catch (error) {
      console.log("Disconnect error:", error);
    }
  };

  // ---------- READ CHARACTERISTIC (ONE-SHOT) ----------

  const readCharacteristic = async (
    serviceUUID: string,
    characteristicUUID: string
  ): Promise<string | null | undefined> => {
    if (!connectedDevice) {
      Alert.alert("No device", "Connect to a device first.");
      return;
    }

    try {
      console.log("Reading characteristic...");
      const characteristic: Characteristic =
        await connectedDevice.readCharacteristicForService(
          serviceUUID,
          characteristicUUID
        );

      const base64Value = characteristic.value ?? null;
      console.log("Read value (base64):", base64Value);
      return base64Value;
    } catch (error) {
      console.log("Read error:", error);
      Alert.alert("Read error", "Failed to read from characteristic.");
    }
  };

  // ---------- SUBSCRIBE TO NOTIFICATIONS ----------

  const subscribeToCharacteristic = (
    serviceUUID: string,
    characteristicUUID: string,
    onValue: (value: string | null) => void
  ): (() => void) | void => {
    if (!connectedDevice) {
      Alert.alert("No device", "Connect to a device first.");
      return;
    }

    const subscription = connectedDevice.monitorCharacteristicForService(
      serviceUUID,
      characteristicUUID,
      (error, characteristic) => {
        if (error) {
          console.log("Notification error:", error);
          return;
        }
        const value = characteristic?.value ?? null;
        console.log("Notification value (base64):", value);
        onValue(value);
      }
    );

    // Return a function so caller can unsubscribe
    return () => {
      subscription.remove();
    };
  };

  return {
    // state
    isScanning,
    devices,
    connectedDevice,

    // actions
    startScan,
    stopScan,
    connectToDevice,
    disconnectFromDevice,
    readCharacteristic,
    subscribeToCharacteristic,
  };
}
