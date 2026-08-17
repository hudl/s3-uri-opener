# S3 URI Opener

![demo](demo.gif)

Chrome extension: type `s3` + space in the address bar, paste an `s3://` URI
(or an `https://...amazonaws.com` URL), hit Enter, and it opens that object
in the AWS S3 console.

## Why the console instead of the raw file

It redirects to the S3 console's object view rather than fetching the file
directly. That relies on your browser already being logged into AWS
(SSO/console session) and needs no AWS credentials stored in the extension —
this works for private buckets like `hudl-experiments-v1` as long as you're
logged into the console with an identity that has access.

The bucket's region is auto-detected via an unauthenticated HEAD request
(AWS returns the `x-amz-bucket-region` header even on a 403), so you don't
need to know or configure it.

## Install (unpacked)

1. Open `chrome://extensions`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked" and select this folder
4. In the address bar, type `s3`, press Tab/Space, then paste e.g.:
   `s3://hudl-experiments-v1/autocap-q65/shards_v2/shard_00027.csv`
5. Press Enter

Also accepts bare `bucket/key`, `https://bucket.s3.amazonaws.com/key`, and
`https://s3.amazonaws.com/bucket/key` forms.

## If you're not logged into the AWS console

You'll land on the S3 console object page but AWS will bounce you to sign
in first — sign in with the same identity you use for `aws sso login`, then
it'll take you to the object.
