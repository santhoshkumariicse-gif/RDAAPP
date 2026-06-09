class UserModel {
  final String id;
  final String email;
  final String fullName;
  final String role;

  const UserModel({
    required this.id,
    required this.email,
    required this.fullName,
    required this.role,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] as String,
      email: json['email'] as String,
      fullName: (json['full_name'] ?? json['fullName']) as String,
      role: json['role'] as String,
    );
  }
}
