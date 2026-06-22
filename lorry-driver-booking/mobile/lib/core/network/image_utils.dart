import 'dart:io';
import 'package:flutter_image_compress/flutter_image_compress.dart';
import 'package:path_provider/path_provider.dart';
import 'package:path/path.dart' as p;

class ImageUtils {
  /// Compresses an image file before upload to save bandwidth and storage.
  /// Enforces limits to 80% quality and 1024x1024 max dimensions.
  static Future<File?> compressImage(File file) async {
    final tempDir = await getTemporaryDirectory();
    final fileName = p.basenameWithoutExtension(file.path);
    final targetPath = p.join(tempDir.path, '${fileName}_compressed.jpg');

    var result = await FlutterImageCompress.compressAndGetFile(
      file.absolute.path,
      targetPath,
      quality: 80,
      minWidth: 1024,
      minHeight: 1024,
      format: CompressFormat.jpeg,
    );

    if (result != null) {
      return File(result.path);
    }
    return null;
  }
}
