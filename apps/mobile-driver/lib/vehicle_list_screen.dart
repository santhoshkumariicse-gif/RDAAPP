import 'package:flutter/material.dart';

class VehicleListScreen extends StatelessWidget {
  const VehicleListScreen({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('My Vehicles'),
        backgroundColor: const Color(0xFF0B4A6F),
      ),
      body: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: 2, // Mock data
        itemBuilder: (context, index) {
          return Card(
            elevation: 2,
            margin: const EdgeInsets.only(bottom: 16),
            child: ListTile(
              contentPadding: const EdgeInsets.all(16),
              leading: const Icon(Icons.local_shipping, size: 40, color: Color(0xFF0B4A6F)),
              title: Text(index == 0 ? 'TN-01-AB-1234' : 'MH-12-CD-5678', style: const TextStyle(fontWeight: FontWeight.bold)),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const SizedBox(height: 4),
                  Text(index == 0 ? 'Mini Truck • 1.5 Tons' : 'HCV • 16 Tons'),
                  const SizedBox(height: 4),
                  Text('Status: ${index == 0 ? 'Approved' : 'Pending'}', style: TextStyle(color: index == 0 ? Colors.green : Colors.orange)),
                ],
              ),
              trailing: const Icon(Icons.chevron_right),
              onTap: () {
                // Navigate to Vehicle Details
              },
            ),
          );
        },
      ),
      floatingActionButton: FloatingActionButton(
        backgroundColor: const Color(0xFF0B4A6F),
        onPressed: () {
          // Navigate to Add Vehicle Screen
        },
        child: const Icon(Icons.add, color: Colors.white),
      ),
    );
  }
}
