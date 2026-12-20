# Be sure to restart your server when you modify this file.

# Configure parameters to be partially matched (e.g. passw matches password) and filtered from the log file.
# Use this to limit dissemination of sensitive information.
# See the ActiveSupport::ParameterFilter documentation for supported notations and behaviors.
Rails.application.config.filter_parameters += [
  :passw, :email, :secret, :token, :_key, :crypt, :salt, :certificate, :otp, :ssn, :cvv, :cvc,
  # 招待コード・引き継ぎコードと、利用者・子どもの名前や生年月日をログに残さない
  # (生年月日は預からなくなったが、古いアプリが送ってくることがあるため残す)
  :code, :name, :birthday
]
