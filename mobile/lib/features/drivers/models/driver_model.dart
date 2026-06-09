class DriverModel {
  final String id;
  final String name;
  final String licenseType;
  final int yearsExperience;
  final double averageRating;
  final bool isAvailable;

  DriverModel({
    required this.id,
    required this.name,
    required this.licenseType,
    required this.yearsExperience,
    required this.averageRating,
    required this.isAvailable,
  });

  factory DriverModel.fromJson(Map<String, dynamic> json) {
    return DriverModel(
      id: json['id'],
      name: json['user']?['name'] ?? 'Unknown',
      licenseType: json['licenseType'] ?? '',
      yearsExperience: json['yearsExperience'] ?? 0,
      averageRating: (json['averageRating'] as num?)?.toDouble() ?? 0.0,
      isAvailable: json['isAvailable'] ?? false,
    );
  }
}
