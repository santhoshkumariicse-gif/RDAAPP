import 'package:flutter/material.dart';

class KycScreen extends StatefulWidget {
  const KycScreen({Key? key}) : super(key: key);

  @override
  State<KycScreen> createState() => _KycScreenState();
}

class _KycScreenState extends State<KycScreen> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Driver KYC Verification'),
        backgroundColor: const Color(0xFF0B4A6F),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Please upload the following documents to get verified. You cannot accept loads until verified.',
              style: TextStyle(color: Colors.redAccent, fontSize: 16),
            ),
            const SizedBox(height: 24),
            _buildDocUploadCard('Driving License (Front & Back)'),
            _buildDocUploadCard('Aadhaar Card (Optional)'),
            _buildDocUploadCard('PAN Card (Optional)'),
            _buildDocUploadCard('Driver Selfie'),
            const SizedBox(height: 32),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                onPressed: () {
                  // Submit logic
                },
                style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0B4A6F)),
                child: const Text('Submit KYC for Review', style: TextStyle(fontSize: 18, color: Colors.white)),
              ),
            )
          ],
        ),
      ),
    );
  }

  Widget _buildDocUploadCard(String title) {
    return Card(
      elevation: 2,
      margin: const EdgeInsets.only(bottom: 16),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        leading: const Icon(Icons.file_upload, color: Color(0xFF0B4A6F), size: 36),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
        subtitle: const Text('Status: Pending Upload'),
        trailing: ElevatedButton(
          onPressed: () {},
          child: const Text('Upload'),
        ),
      ),
    );
  }
}
